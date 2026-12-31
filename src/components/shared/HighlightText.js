/**
 * Affiche un texte en surlignant les passages qui correspondent à la recherche.
 * Le texte reste du texte : aucun HTML n'est interprété.
 */
export default function HighlightText({ text = "", query = "" }) {
  const value = text || "";
  const term = query.trim();
  if (!term) return value;

  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = value.split(new RegExp(`(${escaped})`, "gi"));

  return parts.map((part, index) =>
    index % 2 === 1 ? (
      <mark key={index} className="bg-yellow-200">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
