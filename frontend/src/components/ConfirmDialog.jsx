import { useEffect } from "react";
import { AlertTriangle, Trash2, Info, X } from "lucide-react";

const VARIANT_STYLES = {
  danger: {
    icon: Trash2,
    iconWrap: "bg-forge-danger/15 text-forge-danger",
    confirmBtn: "bg-forge-danger text-white hover:opacity-90",
  },
  warning: {
    icon: AlertTriangle,
    iconWrap: "bg-amber-500/15 text-amber-500",
    confirmBtn: "bg-forge-success text-white hover:opacity-90",
  },
  info: {
    icon: Info,
    iconWrap: "bg-forge-accent/15 text-forge-accent",
    confirmBtn: "bg-forge-accent text-white hover:bg-forge-accentHover",
  },
};

export default function ConfirmDialog({
  isOpen,
  title = "Are you sure?",
  message = "",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  isAlert = false,
  loading = false,
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !loading) {
        onClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.danger;
  const Icon = style.icon;

  return (
    <div
      onClick={() => !loading && onClose?.()}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-forge-surface w-full max-w-md rounded-xl shadow-brand border border-forge-border p-6 space-y-4 animate-in zoom-in-95 duration-200 relative"
      >
        <button
          type="button"
          disabled={loading}
          onClick={onClose}
          className="absolute top-4 right-4 text-forge-textSecondary hover:text-forge-textPrimary transition-colors cursor-pointer disabled:opacity-50"
          aria-label="Close dialog"
        >
          <X size={18} />
        </button>

        <div className="flex items-start gap-3 pr-6">
          <div className={`p-2.5 rounded-xl shrink-0 ${style.iconWrap}`}>
            <Icon size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-forge-textPrimary">
              {title}
            </h3>
            {message && (
              <p className="text-sm text-forge-textSecondary mt-1 leading-relaxed">
                {message}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          {!isAlert && (
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-forge-bg border border-forge-border text-forge-textPrimary hover:bg-forge-surfaceHover transition-colors cursor-pointer disabled:opacity-50"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => (onConfirm ? onConfirm() : onClose?.())}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${style.confirmBtn}`}
          >
            {loading ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
