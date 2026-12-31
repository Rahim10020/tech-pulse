/**
 * Article creation page component.
 * Provides a rich text editor interface for creating and publishing articles.
 * Includes auto-save functionality, image upload, and draft management.
 */
"use client";

import { Suspense, useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ROUTES, getArticleRoute } from "@/lib/routes";
import { useAuth } from "@/context/AuthProvider";
import { useToast } from "@/context/ToastProvider";
import { useAutoSave } from "@/hooks/useAutoSave";
import SaveIndicator from "@/components/shared/SaveIndicator";
import TiptapEditor from "@/components/shared/TiptapEditor";
import { FileText, Save, Folder } from "lucide-react";
import Select from "@/components/ui/Select";
import { useConfirm } from "@/hooks/useConfirm";

export default function CreateArticlePage() {
  return (
    <Suspense fallback={null}>
      <ArticleEditor />
    </Suspense>
  );
}

function ArticleEditor() {
  const { user, loading } = useAuth();
  const { success, error } = useToast();
  const router = useRouter();
  const { confirm, confirmDialog } = useConfirm();
  const searchParams = useSearchParams();
  const isEditorMode = searchParams.get("editor") === "1";
  const draftParam = searchParams.get("draft");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [categories, setCategories] = useState([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [currentDraftId, setCurrentDraftId] = useState(null);
  const [loadingDraft, setLoadingDraft] = useState(!!draftParam);
  const loadedDraftRef = useRef(null);

  const [formData, setFormData] = useState({
    title: "",
    content: "",
    description: "",
    category: "", // sera traite comme "non-classe"
    tags: [],
    readTime: "",
    featured: false,
  });

  // Fonction pour extraire la première image du contenu HTML
  const extractFirstImageFromContent = useCallback((htmlContent) => {
    if (!htmlContent) return null;

    // Créer un parser DOM temporaire
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlContent, "text/html");

    // Chercher la première image
    const firstImg = doc.querySelector("img");

    if (!firstImg) return null;

    const src = firstImg.getAttribute("src") || firstImg.src || "";
    if (!src) return null;

    // Accepter soit un chemin local d'upload, soit une URL absolue http(s)
    const isLocalUpload =
      src.startsWith("/uploads/") || src.includes("/uploads/");
    const isHttpUrl = /^https?:\/\//i.test(src);

    if (isLocalUpload || isHttpUrl) {
      return src;
    }

    return null;
  }, []);

  // Calculer le temps de lecture à partir du contenu HTML
  const calculateReadingTime = useCallback((htmlContent) => {
    const textContent = htmlContent.replace(/<[^>]*>/g, "");
    const wordCount = textContent
      .split(/\s+/)
      .filter((word) => word.length > 0).length;
    const readingTimeMinutes = Math.ceil(wordCount / 200);
    return `${readingTimeMinutes} min`;
  }, []);

  // Fonction pour mettre à jour les données du formulaire
  const updateFormData = useCallback((field, value) => {
    setFormData((prev) => {
      const newData = { ...prev, [field]: value };
      setHasUnsavedChanges(true);
      return newData;
    });
  }, []);

  // Calculer le temps de lecture
  const readingTime = calculateReadingTime(formData.content);

  // fonction d'autosave
  const handleAutoSave = useCallback(
    async (data) => {
      try {
        // Extraire la première image du contenu pour les brouillons aussi
        const imageUrl = extractFirstImageFromContent(data.content);

        const response = await fetch("/api/drafts/auto-save", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            ...data,
            imageUrl,
            readTime: calculateReadingTime(data.content),
            existingDraftId: currentDraftId,
          }),
        });

        const result = await response.json();

        if (result.success) {
          if (result.isNew) {
            setCurrentDraftId(result.article.id);
          }
          setHasUnsavedChanges(false);
          return result;
        } else {
          console.error("Auto-save API error:", result.error);
          throw new Error(result.error);
        }
      } catch (err) {
        console.error("Auto-save failed:", err);
        throw err;
      }
    },
    [currentDraftId, calculateReadingTime, extractFirstImageFromContent],
  );

  // Hook de sauvegarde automatique
  const { isSaving, forceSave, lastSaved } = useAutoSave(formData, {
    delay: 30000,
    minLength: 10,
    enabled:
      !loading && user && (formData.title.trim() || formData.content.trim()),
    onSave: handleAutoSave,
    onError: (err) => {
      console.error("Auto-save error:", err);
    },
  });

  // Gestionnaire pour l'upload d'images depuis Tiptap
  const handleTiptapImageUpload = useCallback(
    async (file) => {
      try {
        const formDataUpload = new FormData();
        formDataUpload.append("file", file);

        const response = await fetch("/api/upload", {
          method: "POST",
          credentials: "include",
          body: formDataUpload,
        });

        const data = await response.json();

        if (data.success) {
          setHasUnsavedChanges(true);
          return data;
        } else {
          throw new Error(data.error);
        }
      } catch (err) {
        error("Erreur lors de l'upload de l'image");
        throw err;
      }
    },
    [error],
  );

  // fonction de sauvegarde manuelle
  const handleSaveDraft = useCallback(async () => {
    if (!formData.title.trim() && !formData.content.trim()) {
      error("Au moins un titre ou du contenu est requis pour sauvegarder");
      return;
    }

    setIsSavingDraft(true);
    try {
      const result = await forceSave();
      if (result?.success) {
        success(
          result.unchanged
            ? "Le brouillon est déjà à jour"
            : "Brouillon sauvegardé avec succès!",
        );
      } else {
        error("Erreur lors de la sauvegarde du brouillon");
      }
    } catch (err) {
      console.error("Error saving draft:", err);
      error("Erreur lors de la sauvegarde du brouillon");
    } finally {
      setIsSavingDraft(false);
    }
  }, [formData.title, formData.content, error, success, forceSave]);

  // Rediriger si non connecté
  useEffect(() => {
    if (!loading && !user) {
      router.push(ROUTES.LOGIN);
    }
  }, [user, loading, router]);

  // Rouvrir le brouillon demandé dans l'adresse (/create?draft=ID)
  const userId = user?.id;
  useEffect(() => {
    if (!draftParam || !userId || loadedDraftRef.current === draftParam) return;
    loadedDraftRef.current = draftParam;

    async function loadDraft() {
      try {
        const response = await fetch(`/api/drafts/${draftParam}`, {
          credentials: "include",
        });
        const data = await response.json();
        if (!data.success) {
          error(data.error || "Brouillon non trouvé");
          return;
        }

        const { draft } = data;
        const category = draft.category?.slug;
        setFormData((prev) => ({
          ...prev,
          title: draft.title || "",
          content: draft.content || "",
          description: draft.description || "",
          category: category && category !== "non-classe" ? category : "",
          featured: draft.featured || false,
        }));
        setCurrentDraftId(draft.id);
      } catch (err) {
        console.error("Error loading draft:", err);
        error("Erreur lors du chargement du brouillon");
      } finally {
        setLoadingDraft(false);
      }
    }
    loadDraft();
  }, [draftParam, userId, error]);

  // Charger les catégories
  useEffect(() => {
    async function fetchCategories() {
      try {
        const response = await fetch("/api/categories?type=all");
        const data = await response.json();
        // Filtrer pour exclure la catégorie "non-classe" des options
        const filteredCategories = data.categories.filter(
          (cat) => cat.slug !== "non-classe",
        );
        setCategories(filteredCategories);
      } catch (err) {
        console.error("Error fetching categories:", err);
        error("Erreur lors du chargement des catégories");
      }
    }
    fetchCategories();
  }, [error]);

  // Mettre à jour automatiquement le temps de lecture
  useEffect(() => {
    if (readingTime && readingTime !== formData.readTime) {
      setFormData((prev) => ({ ...prev, readTime: readingTime }));
    }
  }, [readingTime, formData.readTime]);

  // Écouter l'événement de sauvegarde forcée (Ctrl+S)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.key === "s") {
        e.preventDefault();
        if (formData.title.trim()) {
          handleSaveDraft();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [formData.title, handleSaveDraft]);

  // Avertir avant de quitter si changements non sauvegardés
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // fonction de publication
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation côté client
    if (!formData.title.trim()) {
      error("Le titre est requis");
      return;
    }

    if (!formData.content.trim()) {
      error("Le contenu est requis");
      return;
    }

    if (!formData.category) {
      error("Veuillez sélectionner une catégorie pour publier l'article");
      return;
    }

    setIsSubmitting(true);
    try {
      // Extraire la première image du contenu
      const imageUrl = extractFirstImageFromContent(formData.content);

      // Un article déjà enregistré en brouillon est publié à partir de ce
      // brouillon, pour ne pas laisser une copie derrière lui
      const response = await fetch(
        currentDraftId ? `/api/drafts/${currentDraftId}` : "/api/articles",
        {
          method: currentDraftId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            ...formData,
            imageUrl,
            ...(currentDraftId && { action: "publish" }),
          }),
        },
      );

      const data = await response.json();

      if (data.success) {
        success("Article publié avec succès!");
        setHasUnsavedChanges(false);

        if (currentDraftId) {
          setCurrentDraftId(null);
        }

        router.push(getArticleRoute(data.article.slug));
      } else {
        error(data.error || "Erreur lors de la publication");
      }
    } catch (err) {
      console.error("Error creating article:", err);
      error("Erreur lors de la publication");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = async () => {
    if (hasUnsavedChanges) {
      const confirmLeave = await confirm({
        title: "Quitter sans enregistrer",
        message:
          "Vous avez des modifications non sauvegardées. Êtes-vous sûr de vouloir quitter ?",
        confirmText: "Quitter",
      });
      if (!confirmLeave) return;
    }
    router.back();
  };

  // Fonction pour gérer les changements de contenu
  const handleContentChange = useCallback(
    (newContent) => {
      updateFormData("content", newContent);
    },
    [updateFormData],
  );

  // Gestionnaire pour les changements de titre
  const handleTitleChange = useCallback(
    (e) => {
      updateFormData("title", e.target.value);
    },
    [updateFormData],
  );

  // Détermine si on peut publier
  const canPublish =
    formData.title.trim() &&
    formData.content.trim() &&
    formData.category &&
    !isSubmitting;

  if (loading || loadingDraft) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Contenu principal */}
      <div className={`container py-4 ${isEditorMode ? "pt-4" : "pt-10"}`}>
        <div className="flex flex-col">
          {/* Page Header */}
          <div
            className={`sticky ${isEditorMode ? "top-0" : "top-20"} bg-white z-10 border-b border-gray-200 p-4 mb-6`}
          >
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="flex-1">
                <h1 className="h1-title text-gray-900 mb-2">
                  Créer un article
                </h1>
                <SaveIndicator
                  isSaving={isSaving || isSavingDraft}
                  lastSaved={lastSaved}
                  hasUnsavedChanges={hasUnsavedChanges}
                />
              </div>

              {/* Sélection de catégorie */}
              <div className="md:w-64">
                <Select
                  label="Catégorie de l'article"
                  value={formData.category}
                  onChange={(value) => updateFormData("category", value)}
                  className="search-input-field w-full"
                  options={[
                    {
                      value: "",
                      label: currentDraftId
                        ? "Brouillon (non classé)"
                        : "Sélectionner une catégorie...",
                    },
                    ...categories.map(({ slug, name }) => ({
                      value: slug,
                      label: name,
                    })),
                  ]}
                />
              </div>

              {/* Informations de l'article */}
              <div className="flex flex-col items-start">
                <div className="text-xs font-normal text-gray-600">
                  Temps de lecture:{" "}
                  <span className="font-medium">{readingTime}</span>
                </div>
                <div className="text-xs font-normal text-gray-500">
                  {
                    formData.content
                      .replace(/<[^>]*>/g, "")
                      .split(/\s+/)
                      .filter((word) => word.length > 0).length
                  }{" "}
                  mots
                </div>
              </div>

              {/* Bouton d'aide stylé */}
              <div className="relative group shrink-0">
                <button className="p-2 text-gray-400 hover:text-blue-600 rounded-full hover:bg-blue-50 transition-colors">
                  <svg
                    className="w-3 h-3"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
                {/* Tooltip au survol */}
                <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] p-4 bg-white border border-gray-200 rounded-sm shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 origin-top-right z-10">
                  <h4 className="font-semibold text-gray-600 mb-3">
                    Guide rapide
                  </h4>
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-normal text-gray-700">
                      <FileText className="w-2 h-2 text-gray-600 flex-shrink-0" />
                      <span>Sauvegarde automatique toutes les 30s</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-700">
                      <Save className="w-2 h-2 text-gray-600 flex-shrink-0" />
                      <span>Ctrl+S pour sauvegarder manuellement</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-700">
                      <Folder className="w-2 h-2 text-gray-600 flex-shrink-0" />
                      <span>Catégorie obligatoire pour publier</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="code">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Title Input */}
              <div className="pb-4">
                <input
                  type="text"
                  placeholder="TITRE DE VOTRE ARTICLE..."
                  value={formData.title}
                  onChange={handleTitleChange}
                  className="w-full text-3xl lg:text-4xl bg-transparent font-bold text-gray-900 placeholder-gray-400 border-none outline-none"
                />
              </div>

              {/* Éditeur Tiptap */}
              <div className="">
                <TiptapEditor
                  content={formData.content}
                  onChange={handleContentChange}
                  placeholder="Commencez à écrire votre article... Partagez vos idées, vos expériences, vos découvertes !"
                  onImageUpload={handleTiptapImageUpload}
                  className="min-h-[500px]"
                />
              </div>

              {/* Footer Actions */}
              <div className="border-t border-gray-200 pt-6 pb-6">
                <div className="flex flex-col sm:flex-row items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={handleBack}
                    className="btn-secondary w-full sm:w-auto"
                  >
                    Annuler
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveDraft}
                    disabled={
                      isSavingDraft ||
                      (!formData.title.trim() && !formData.content.trim())
                    }
                    className="btn-secondary w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    title="Sauvegarder en brouillon (Ctrl+S)"
                  >
                    {isSavingDraft ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-700"></div>
                        <span>Sauvegarde...</span>
                      </>
                    ) : (
                      <span>Sauvegarder le brouillon</span>
                    )}
                  </button>

                  <button
                    type="submit"
                    disabled={!canPublish}
                    className="btn-primary w-full sm:w-auto disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    title={
                      !formData.category
                        ? "Sélectionnez une catégorie pour publier"
                        : ""
                    }
                  >
                    {isSubmitting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <span>Publication...</span>
                      </>
                    ) : (
                      <span>Publier l&apos;article</span>
                    )}
                  </button>
                </div>

                {/* Message d'aide */}
                {!formData.category &&
                  (formData.title.trim() || formData.content.trim()) && (
                    <div className="mt-3 text-right">
                      <p className="small-text text-orange-600">
                        💡 Sélectionnez une catégorie pour pouvoir publier votre
                        article
                      </p>
                    </div>
                  )}
              </div>
            </form>
          </div>
        </div>
      </div>

      {confirmDialog}
    </div>
  );
}
