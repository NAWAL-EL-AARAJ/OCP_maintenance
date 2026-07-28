export default function Table({ children }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-soft overflow-x-auto animate-fade-in-up">
      <table className="w-full text-sm">{children}</table>
    </div>
  );
}

export function Th({ children, className = "text-left" }) {
  return (
    <th className={`px-4 py-3 font-semibold text-gray-500 text-xs uppercase tracking-wide ${className}`}>
      {children}
    </th>
  );
}

export function Tr({ children, className = "", style }) {
  return (
    <tr
      style={style}
      className={`border-b border-gray-100 last:border-0 hover:bg-gray-50/80 transition-colors animate-fade-in-up ${className}`}
    >
      {children}
    </tr>
  );
}
