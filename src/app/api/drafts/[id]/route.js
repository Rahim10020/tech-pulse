// app/api/drafts/[id]/route.js - Modifier, publier ou supprimer un brouillon
import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { PERMISSIONS, isAdmin } from "@/lib/auth-roles";
import {
  getDraftById,
  publishDraft,
  updateDraft,
  deleteDraft,
} from "@/lib/articles";

async function getDraftHandler(request, { params }) {
  const { id } = await params;
  const draft = await getDraftById(parseInt(id), request.user.id);

  if (!draft) {
    return NextResponse.json(
      { error: "Brouillon non trouvé" },
      { status: 404 },
    );
  }
  return NextResponse.json({ success: true, draft });
}

async function updateDraftHandler(request, { params }) {
  try {
    const { action, ...updateData } = await request.json();
    const { id } = await params;
    const draftId = parseInt(id);

    // Seul un admin peut mettre un article en vedette
    if (!isAdmin(request.user)) delete updateData.featured;

    if (action === "publish") {
      // Enregistrer d'abord les dernières modifications de l'éditeur
      if (updateData.content !== undefined) {
        const saved = await updateDraft(draftId, request.user.id, updateData);
        if (!saved.success) {
          return NextResponse.json({ error: saved.error }, { status: 400 });
        }
      }

      // Publier le brouillon
      const result = await publishDraft(draftId, request.user.id);

      if (result.success) {
        return NextResponse.json({
          success: true,
          article: result.article,
          message: "Brouillon publié avec succès",
        });
      } else {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
    } else {
      // Mise à jour du brouillon
      const result = await updateDraft(draftId, request.user.id, updateData);

      if (result.success) {
        return NextResponse.json({
          success: true,
          article: result.article,
          message: "Brouillon mis à jour avec succès",
        });
      } else {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
    }
  } catch (error) {
    console.error("Error handling draft:", error);
    return NextResponse.json(
      { error: "Erreur interne du serveur" },
      { status: 500 }
    );
  }
}

async function deleteDraftHandler(request, { params }) {
  try {
    const { id } = await params;
    const draftId = parseInt(id);
    const result = await deleteDraft(draftId, request.user.id);

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: "Brouillon supprimé avec succès",
      });
    } else {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
  } catch (error) {
    console.error("Error deleting draft:", error);
    return NextResponse.json(
      { error: "Erreur lors de la suppression du brouillon" },
      { status: 500 }
    );
  }
}

export const GET = withAuth(getDraftHandler);
export const PUT = withAuth(updateDraftHandler, {
  permission: PERMISSIONS.CREATE_ARTICLE,
});
export const DELETE = withAuth(deleteDraftHandler);
