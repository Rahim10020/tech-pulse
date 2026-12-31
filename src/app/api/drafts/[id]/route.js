// app/api/drafts/[id]/route.js - Modifier, publier ou supprimer un brouillon
import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { PERMISSIONS, isAdmin } from "@/lib/auth-roles";
import { publishDraft, updateDraft, deleteDraft } from "@/lib/articles";

async function updateDraftHandler(request, { params }) {
  try {
    const { action, ...updateData } = await request.json();
    const { id } = await params;
    const draftId = parseInt(id);

    if (action === "publish") {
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
      // Seul un admin peut mettre un article en vedette
      if (!isAdmin(request.user)) delete updateData.featured;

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

export const PUT = withAuth(updateDraftHandler, {
  permission: PERMISSIONS.CREATE_ARTICLE,
});
export const DELETE = withAuth(deleteDraftHandler);
