"use client";

type CredentialsModalProps = {
  name: string;
  email: string;
  tempPassword: string;
  onClose: () => void;
};

export default function CredentialsModal({
  name,
  email,
  tempPassword,
  onClose,
}: CredentialsModalProps) {
  async function copyCredentials() {
    const text = `Usuario: ${email}\nContraseña temporal: ${tempPassword}`;

    await navigator.clipboard.writeText(text);
  }

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gray-200">
        <div className="p-6 border-b">
          <h2 className="text-xl font-bold text-[#0F41A6]">
            Asesor creado correctamente
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Guarda o comparte estas credenciales con el asesor.
          </p>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <p className="text-xs text-gray-500">Nombre</p>
            <p className="font-semibold text-gray-800">{name}</p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Correo</p>
            <p className="font-semibold text-gray-800">{email}</p>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
            <p className="text-xs text-gray-500 mb-1">
              Contraseña temporal
            </p>

            <p className="font-mono font-bold text-[#0F41A6] break-all">
              {tempPassword}
            </p>
          </div>

          <p className="text-sm text-gray-500">
            El asesor podrá iniciar sesión con este correo y contraseña temporal.
          </p>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 p-4 border-t bg-gray-50 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-semibold hover:bg-gray-100 transition"
          >
            Aceptar
          </button>

          <button
            type="button"
            onClick={copyCredentials}
            className="px-4 py-2 rounded-lg bg-[#0540F2] text-white font-semibold hover:bg-[#0F41A6] transition"
          >
            Copiar credenciales
          </button>
        </div>
      </div>
    </div>
  );
}