// app/api/auth/google-session/route.js - Fin de la connexion avec Google
import { NextResponse } from "next/server";
import { auth, createToken } from "@/lib/auth";
import { getUserById } from "@/lib/auth-db";
import { ROUTES } from "@/lib/routes";
export const runtime = "nodejs";

// Cookies de session de NextAuth (préfixés par __Secure- en https)
const NEXTAUTH_COOKIES = [
  "authjs.session-token",
  "__Secure-authjs.session-token",
];

/**
 * GET /api/auth/google-session
 * Échange la session ouverte par Google contre le cookie "token" du site,
 * puis supprime la session NextAuth pour que la déconnexion soit complète.
 */
export async function GET(request) {
  const session = await auth();
  const user = session?.user?.id ? await getUserById(session.user.id) : null;

  const response = NextResponse.redirect(
    new URL(user ? ROUTES.HOME : ROUTES.LOGIN, request.nextUrl.origin),
  );

  if (user) {
    const token = await createToken({
      userId: user.id,
      email: user.email,
      username: user.username,
      role: user.role || "reader",
    });
    response.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60, // 7 jours
      path: "/",
    });
  }

  for (const name of NEXTAUTH_COOKIES) {
    response.cookies.set(name, "", {
      httpOnly: true,
      secure: name.startsWith("__Secure-"),
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    });
  }
  return response;
}
