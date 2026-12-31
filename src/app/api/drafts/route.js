// app/api/drafts/route.js - Liste des brouillons de l'utilisateur connecté
import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api-auth";
import { getDraftsByAuthor } from "@/lib/articles";
import { validatePaginationParams } from "@/lib/validation-utils";

async function listDraftsHandler(request) {
  try {
    const { searchParams } = new URL(request.url);
    const { limit } = validatePaginationParams(searchParams);

    const drafts = await getDraftsByAuthor(request.user.id, limit);

    return NextResponse.json({ success: true, drafts });
  } catch (error) {
    console.error("Error fetching drafts:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des brouillons" },
      { status: 500 },
    );
  }
}

export const GET = withAuth(listDraftsHandler);
