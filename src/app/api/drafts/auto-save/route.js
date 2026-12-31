// app/api/drafts/auto-save/route.js - Sauvegarde automatique des brouillons
import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/api-auth';
import { PERMISSIONS } from '@/lib/auth-roles';
import { updateOrCreateDraft } from '@/lib/articles';

async function autoSaveHandler(request) {
  try {
    const { existingDraftId, ...draftData } = await request.json();

    // L'auto-save sauvegarde TOUJOURS en brouillon
    const result = await updateOrCreateDraft(
      {
        ...draftData,
        authorId: request.user.id
      },
      existingDraftId ? parseInt(existingDraftId) : null
    );

    if (result.success) {
      return NextResponse.json({
        success: true,
        article: result.article,
        isNew: result.isNew || false,
        message: result.isNew ? 'Nouveau brouillon créé' : 'Brouillon mis à jour'
      });
    } else {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('Error in auto-save:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la sauvegarde automatique' },
      { status: 500 }
    );
  }
}

export const POST = withAuth(autoSaveHandler, { permission: PERMISSIONS.CREATE_ARTICLE });
