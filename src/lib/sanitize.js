// lib/sanitize.js - Nettoyage du HTML des articles (côté serveur uniquement)
import sanitizeHtml from "sanitize-html";

// Balises et attributs que l'éditeur Tiptap peut produire, rien de plus
const ARTICLE_OPTIONS = {
  allowedTags: [
    "h1", "h2", "h3", "h4", "h5", "h6",
    "p", "br", "hr", "blockquote", "pre", "code",
    "strong", "b", "em", "i", "s", "u", "del", "mark", "sub", "sup", "span",
    "ul", "ol", "li", "a", "img",
    "table", "thead", "tbody", "tfoot", "tr", "th", "td", "colgroup", "col",
  ],
  allowedAttributes: {
    "*": ["class"],
    a: ["href", "target", "rel", "title"],
    img: ["src", "alt", "title", "width", "height"],
    ol: ["start", "type"],
    th: ["colspan", "rowspan", "colwidth"],
    td: ["colspan", "rowspan", "colwidth"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: { img: ["http", "https"] },
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs:
        attribs.target === "_blank"
          ? { ...attribs, rel: "noopener noreferrer nofollow" }
          : attribs,
    }),
  },
};

/**
 * Retire du HTML d'un article tout ce qui pourrait exécuter du code
 * @param {string} html - Le contenu HTML de l'article
 * @returns {string} Le HTML sans script, gestionnaire d'événement ni lien piégé
 */
export function sanitizeArticleHtml(html) {
  if (typeof html !== "string") return "";
  return sanitizeHtml(html, ARTICLE_OPTIONS);
}

/**
 * Vérifie qu'une adresse est bien une adresse web http(s)
 * @param {string} value - L'adresse à vérifier
 * @returns {boolean}
 */
function isHttpUrl(value) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

/**
 * Met en forme l'adresse d'un site web saisie par un utilisateur
 * @param {string} value - L'adresse saisie, avec ou sans https://
 * @returns {string|null} L'adresse complète, ou null si elle est invalide
 */
export function normalizeWebsite(value) {
  const text = value.trim();
  const url = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  return isHttpUrl(url) ? url : null;
}

/**
 * N'accepte pour une image qu'une adresse http(s) ou un fichier du site
 * @param {string} value - L'adresse de l'image
 * @returns {string|null}
 */
export function safeImageUrl(value) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (/^\/(?!\/)/.test(text) || isHttpUrl(text)) return text;
  return null;
}
