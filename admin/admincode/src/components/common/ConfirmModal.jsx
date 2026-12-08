import { Trash2, X } from "lucide-react";

const ConfirmModal = ({
  isOpen,
  subtitle = "Permanent Action",
  title = "Confirm Delete",
  message,
  confirmText = "Delete",
  loading = false,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F201F]/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#B4AB99]/55 bg-[#FAF6F0] shadow-[0_24px_60px_rgba(31,32,31,0.28)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#B4AB99]/35 bg-[#F3EDE4] px-6 py-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#72271D]/20 bg-[#72271D]/10 text-[#72271D]">
              <Trash2 className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#72271D]">
                {subtitle}
              </p>
              <h3 className="font-serif text-xl font-bold text-[#1F201F]">
                {title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="cursor-pointer rounded-lg p-1.5 text-[#626560] transition hover:bg-white/80 hover:text-[#1F201F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          <p className="text-sm leading-relaxed text-[#626560]">{message}</p>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-[#B4AB99]/30 bg-white/70 px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="cursor-pointer rounded-xl border border-[#B4AB99]/60 bg-white px-4 py-2.5 text-xs font-semibold text-[#1F201F] transition hover:bg-[#FAF6F0]"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="cursor-pointer rounded-xl bg-[#72271D] px-5 py-2.5 text-xs font-semibold text-[#FAF6F0] shadow-[0_4px_14px_rgba(114,39,29,0.22)] transition hover:bg-[#5A1E16] disabled:opacity-60"
          >
            {loading ? "Deleting..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;