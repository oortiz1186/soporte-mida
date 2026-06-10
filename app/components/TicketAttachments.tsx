"use client";
import { infoEmpresa } from "../components/config/empresa";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Attachment = {
  id: string;
  ticket_id: string;
  file_name: string;
  file_path: string;
  file_type?: string | null;
  file_size?: number | null;
  uploaded_by?: string | null;
  created_at?: string | null;
};

type Props = {
  ticketId: string;
  ticketNumber?: string | null;
  advisorName?: string;
  advisorUserId?: string;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
};

export default function TicketAttachments({
  ticketId,
  ticketNumber,
  advisorName,
  advisorUserId,
  showToast,
}: Props) {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);

  async function loadAttachments() {
    const { data, error } = await supabase
      .from("ticket_attachments")
      .select("*")
      .eq("ticket_id", ticketId)
      .order("created_at", { ascending: false });

    if (error) {
      showToast("No se pudieron cargar los archivos.", "error");
      return;
    }

    setAttachments(data || []);
  }

  useEffect(() => {
    loadAttachments();
  }, [ticketId]);

  async function uploadFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (file.size > infoEmpresa.limiteArchivoMb * 1024 * 1024) {
      showToast(
        `El archivo no debe superar los ${infoEmpresa.limiteArchivoMb} MB.`,
        "error",
      );
      return;
    }

    setUploading(true);

    const safeName = file.name.replace(/\s+/g, "-");
    const filePath = `${ticketId}/${Date.now()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from(infoEmpresa.storageTicketsBucket)
      .upload(filePath, file);

    if (uploadError) {
      setUploading(false);
      showToast(uploadError.message, "error");
      return;
    }

    const { error: insertError } = await supabase
      .from("ticket_attachments")
      .insert([
        {
          ticket_id: ticketId,
          file_name: file.name,
          file_path: filePath,
          file_type: file.type,
          file_size: file.size,
          uploaded_by: advisorName || null,
          uploaded_by_user_id: advisorUserId || null,
        },
      ]);

    setUploading(false);
    event.target.value = "";

    if (insertError) {
      showToast(insertError.message, "error");
      return;
    }

    showToast("Archivo adjuntado correctamente.", "success");
    await loadAttachments();
  }

  async function downloadFile(filePath: string) {
    const { data, error } = await supabase.storage
      .from(infoEmpresa.storageTicketsBucket)
      .createSignedUrl(filePath, 60);

    if (error || !data?.signedUrl) {
      showToast("No se pudo descargar el archivo.", "error");
      return;
    }

    window.open(data.signedUrl, "_blank");
  }

  async function deleteFile(attachment: Attachment) {
    const { error: storageError } = await supabase.storage
      .from(infoEmpresa.storageTicketsBucket)
      .remove([attachment.file_path]);

    if (storageError) {
      showToast(storageError.message, "error");
      return;
    }

    const { error: dbError } = await supabase
      .from("ticket_attachments")
      .delete()
      .eq("id", attachment.id);

    if (dbError) {
      showToast(dbError.message, "error");
      return;
    }

    showToast("Archivo eliminado.", "success");
    await loadAttachments();
  }

  function formatSize(size?: number | null) {
    if (!size) return "";
    return `${(size / 1024 / 1024).toFixed(2)} MB`;
  }

  return (
    <section className="bg-white rounded-xl p-4 border border-[#618FCE]/20">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <div>
          <h3 className="font-bold">Archivos adjuntos</h3>
          <p className="text-sm text-[#0F41A6]/60">
            Evidencias, capturas, PDFs o documentos del ticket.
          </p>
        </div>

        <label className="cursor-pointer bg-[#0540F2] hover:bg-[#0F41A6] text-white px-4 py-2 rounded-lg text-sm font-semibold transition">
          {uploading ? "Subiendo..." : "Adjuntar archivo"}
          <input
            type="file"
            accept={infoEmpresa.extensionesAdjuntosPermitidas}
            className="hidden"
            onChange={uploadFile}
            disabled={uploading}
          />
        </label>
      </div>

      {attachments.length === 0 && (
        <p className="text-sm text-[#0F41A6]/70">
          Aún no hay archivos adjuntos.
        </p>
      )}

      <div className="space-y-3">
        {attachments.map((file) => (
          <div
            key={file.id}
            className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-[#F2F2F2] rounded-lg p-3 border border-[#618FCE]/20"
          >
            <div>
              <p className="font-semibold text-sm">{file.file_name}</p>
              <p className="text-xs text-[#0F41A6]/60">
                {formatSize(file.file_size)} · {file.uploaded_by || "Asesor"} ·{" "}
                {file.created_at
                  ? new Date(file.created_at).toLocaleString()
                  : ""}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => downloadFile(file.file_path)}
                className="bg-white text-[#0F41A6] border border-[#618FCE]/40 hover:bg-blue-50 px-3 py-2 rounded-lg text-sm font-semibold transition"
              >
                Ver
              </button>

              <button
                type="button"
                onClick={() => deleteFile(file)}
                className="bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 px-3 py-2 rounded-lg text-sm font-semibold transition"
              >
                Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
