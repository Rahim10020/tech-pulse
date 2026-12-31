// ==========================================
// 4. app/api/comments/[commentId]/report/route.js
// ==========================================
import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { getUserById } from "@/lib/auth-db";
import { prisma } from "@/lib/prisma";

// POST - Signaler un commentaire
export async function POST(request, { params }) {
  try {
    const { commentId } = await params;
    const token = request.cookies.get("token")?.value;

    if (!token) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const decoded = await verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ error: "Token invalide" }, { status: 401 });
    }

    // Vérifier que le commentaire existe
    const comment = await prisma.comment.findUnique({
      where: { id: parseInt(commentId) },
      include: {
        author: {
          select: { id: true, username: true },
        },
        article: {
          select: { id: true, title: true, slug: true },
        },
      },
    });

    if (!comment) {
      return NextResponse.json(
        { error: "Commentaire non trouvé" },
        { status: 404 },
      );
    }

    // On ne peut pas signaler son propre commentaire
    if (comment.authorId === decoded.userId) {
      return NextResponse.json(
        { error: "Vous ne pouvez pas signaler votre propre commentaire" },
        { status: 400 },
      );
    }

    // Le signalement arrive dans les messages de contact du tableau de bord
    const reporter = await getUserById(decoded.userId);
    if (!reporter) {
      return NextResponse.json({ error: "Token invalide" }, { status: 401 });
    }

    const subject = `Commentaire signalé n° ${comment.id}`;
    const alreadyReported = await prisma.contact.findFirst({
      where: { email: reporter.email, subject },
    });

    if (!alreadyReported) {
      await prisma.contact.create({
        data: {
          name: reporter.username,
          email: reporter.email,
          subject,
          message:
            `Article : ${comment.article.title} (/articles/${comment.article.slug})\n` +
            `Auteur du commentaire : ${comment.author.username}\n\n` +
            comment.content,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Commentaire signalé aux modérateurs",
    });
  } catch (error) {
    console.error("Error reporting comment:", error);
    return NextResponse.json(
      { error: "Erreur lors du signalement du commentaire" },
      { status: 500 },
    );
  }
}
