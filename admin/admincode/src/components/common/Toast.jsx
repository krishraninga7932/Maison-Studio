import { useEffect } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

const Toast = ({ toast, onClose }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      onClose();
    }, 3500);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const isError = toast.type === "error";

  return (
    <div className="fixed top-6 right-6 z-50 w-full max-w-sm">
      <div
        className={`relative overflow-hidden rounded-2xl border bg-[#FAF6F0] p-4 shadow-[0_18px_40px_rgba(31,32,31,0.18)] ${
          isError ? "border-[#72271D]/45" : "border-[#B4AB99]/65"
        }`}
      >
        <div
          className={`absolute top-0 bottom-0 left-0 w-1.5 ${
            isError ? "bg-[#72271D]" : "bg-[#1F201F]"
          }`}
        />

        <div className="flex items-start gap-3.5 pl-1.5">
          <div
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              isError
                ? "bg-[#72271D]/12 text-[#72271D]"
                : "bg-[#F3EDE4] text-[#1F201F]"
            }`}
          >
            {isError ? (
              <AlertCircle className="h-5 w-5" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-[#72271D]" />
            )}
          </div>

          <div className="flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#72271D]">
              {isError ? "Notice" : "Maison Studio"}
            </p>
            <p className="mt-0.5 font-serif text-base font-bold text-[#1F201F]">
              {toast.title || (isError ? "Action Failed" : "Saved")}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#626560]">
              {toast.message}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1 text-[#626560] transition hover:bg-[#F3EDE4] hover:text-[#1F201F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Toast;