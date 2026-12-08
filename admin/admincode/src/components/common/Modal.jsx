import { X } from "lucide-react";

const Modal = ({
  isOpen,
  isClose,
  subtitle,
  title,
  maxWidth = "max-w-lg",
  children,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F201F]/45 p-4 backdrop-blur-xs">
      <div
        className={`w-full ${maxWidth} overflow-hidden rounded-2xl border border-[#B4AB99]/50 bg-white shadow-[0_24px_60px_rgba(31,32,31,0.2)] transition-all`}
      >
        {/* Modal Top Header */}
        <div className="flex items-center justify-between border-b border-[#B4AB99]/30 bg-[#F3EDE4] px-6 py-4">
          <div>
            {subtitle && (
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#72271D]">
                {subtitle}
              </p>
            )}
            <h3 className="font-serif text-2xl font-bold text-[#1F201F]">
              {title}
            </h3>
          </div>

          <button
            type="button"
            onClick={isClose}
            className="cursor-pointer rounded-lg p-1.5 text-[#626560] transition hover:bg-[#B4AB99]/25 hover:text-[#1F201F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

export default Modal;