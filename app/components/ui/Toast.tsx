"use client";

type ToastType = "success" | "error" | "info";

type ToastProps = {
  message: string;
  type?: ToastType;
  onClose: () => void;
};

export default function Toast({
  message,
  type = "success",
  onClose,
}: ToastProps) {
  const styles = {
    success: "bg-green-600",
    error: "bg-red-600",
    info: "bg-[#0F41A6]",
  };

  const icon = {
    success: "✓",
    error: "!",
    info: "i",
  };

  return (
    <div className="fixed top-5 right-5 z-[200] animate-in fade-in slide-in-from-top-2 duration-200">
      <div
        className={`${styles[type]} text-white rounded-xl shadow-2xl px-5 py-4 flex items-center gap-3 min-w-[280px] max-w-[420px]`}
      >
        <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center font-bold">
          {icon[type]}
        </div>

        <p className="text-sm font-semibold flex-1">{message}</p>

        <button
          type="button"
          onClick={onClose}
          className="text-white/80 hover:text-white text-xl leading-none"
          aria-label="Cerrar notificación"
        >
          ×
        </button>
      </div>
    </div>
  );
}