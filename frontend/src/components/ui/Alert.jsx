import { CheckCircle2, AlertCircle } from "lucide-react";

const STYLES = {
  success: "bg-green-50 text-green-700 border-green-100",
  error: "bg-red-50 text-red-700 border-red-100",
};

const ICONS = { success: CheckCircle2, error: AlertCircle };

export default function Alert({ type = "error", children, className = "" }) {
  const Icon = ICONS[type];
  return (
    <div className={`flex items-start gap-2 text-sm p-3 rounded-lg border ${STYLES[type]} ${className}`}>
      <Icon size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}
