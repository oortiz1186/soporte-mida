"use client";

type ToastProps = {
  message: string;
  type?: "success" | "error" | "info";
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
    info: "bg-[#0540F2]",
  };

  return (
    <div className="fixed top-5 right-5 z-[120] max-w-sm">
      <div
        className={`${styles[type]} text-white px-5 py-4 rounded-xl shadow-lg flex items-start gap-3`}
      >
        <span className="font-bold">
          {type === "success" ? "✓" : type === "error" ? "!" : "i"}
        </span>

        <p className="text-sm font-medium flex-1">
          {message}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="text-white/80 hover:text-white font-bold"
        >
          ×
        </button>
      </div>
    </div>
  );
}