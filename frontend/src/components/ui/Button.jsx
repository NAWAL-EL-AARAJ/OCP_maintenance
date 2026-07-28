import { Loader2 } from "lucide-react";

const VARIANTS = {
  primary:
    "bg-brand-700 text-white shadow-soft hover:bg-brand-800 focus-visible:ring-brand-700 disabled:hover:bg-brand-700",
  secondary:
    "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus-visible:ring-gray-400",
  danger:
    "bg-red-600 text-white shadow-soft hover:bg-red-700 focus-visible:ring-red-600 disabled:hover:bg-red-600",
  ghost:
    "text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus-visible:ring-gray-400",
};

const SIZES = {
  sm: "px-3 py-1.5 text-xs gap-1.5",
  md: "px-4 py-2.5 text-sm gap-2",
};

export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon: Icon,
  fullWidth = false,
  className = "",
  children,
  disabled,
  ...props
}) {
  const iconSize = size === "sm" ? 14 : 16;

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition-all duration-150 active:scale-[0.97] disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
        fullWidth ? "w-full" : ""
      } ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 size={iconSize} className="animate-spin" />
      ) : (
        Icon && <Icon size={iconSize} />
      )}
      {children}
    </button>
  );
}
