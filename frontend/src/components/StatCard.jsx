const COLORS = {
  green: "bg-brand-50 text-brand-700",
  orange: "bg-orange-50 text-orange-600",
  red: "bg-red-50 text-red-600",
  gray: "bg-gray-100 text-gray-600",
};

export default function StatCard({ icon: Icon, label, value, color = "green", style, onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      style={style}
      className={`group bg-white rounded-xl border border-gray-200 shadow-soft p-5 flex items-center gap-4 transition-all duration-300 hover:shadow-card hover:-translate-y-0.5 animate-fade-in-up w-full text-left ${
        onClick ? "cursor-pointer" : ""
      }`}
    >
      <div
        className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 ${COLORS[color]}`}
      >
        <Icon size={22} />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold text-gray-800 leading-tight">{value}</p>
        <p className="text-sm text-gray-500 truncate">{label}</p>
      </div>
    </Tag>
  );
}
