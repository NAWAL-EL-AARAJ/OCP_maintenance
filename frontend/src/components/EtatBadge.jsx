export default function EtatBadge({ etat }) {
  const styles = {
    "Bon état": "bg-green-100 text-green-700",
    "Surveillance": "bg-orange-100 text-orange-700",
    "Critique": "bg-red-100 text-red-700",
  };

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${styles[etat] || "bg-gray-100 text-gray-700"}`}>
      {etat}
    </span>
  );
}