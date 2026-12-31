// middleware.js - Middleware corrigé pour Edge Runtime
import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { ROUTES } from "@/lib/routes";

// Routes qui nécessitent une authentification
// Pour /admin, le rôle est vérifié ensuite en base par AdminLayout et par les API
const protectedRoutes = [
  ROUTES.PROFILE_EDIT,
  ROUTES.CREATE,
  ROUTES.DRAFTS,
  "/admin",
];

// Routes d'authentification (rediriger si déjà connecté)
const authRoutes = [ROUTES.LOGIN, ROUTES.SIGNUP, ROUTES.FORGOT_PASSWORD];

// Routes publiques (toujours accessibles)
const publicRoutes = [
  ROUTES.HOME,
  ROUTES.ARTICLES,
  ROUTES.CATEGORIES,
  ROUTES.ABOUT,
  ROUTES.CONTACT,
];

// Fonction de vérification JWT compatible Edge Runtime
async function verifyTokenEdge(token) {
  try {
    if (!token || typeof token !== "string") {
      return null;
    }

    const JWT_SECRET = process.env.JWT_SECRET;
    if (!JWT_SECRET) {
      console.error("JWT_SECRET manquant");
      return null;
    }

    // Utiliser jose pour l'Edge Runtime
    const secret = new TextEncoder().encode(JWT_SECRET);

    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
      issuer: "pixelpulse-app",
      audience: "pixelpulse-users",
    });

    // jwtVerify vérifie automatiquement l'expiration (exp claim)
    // Pas besoin de vérification manuelle de l'âge du token
    return payload;
  } catch (error) {
    if (error.code === "ERR_JWT_EXPIRED") {
      console.log("Token expiré");
    } else if (error.code === "ERR_JWT_INVALID") {
      console.log("Token invalide");
    } else {
      console.error("Erreur vérification token:", error.message);
    }
    return null;
  }
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("token")?.value;

  // Log en mode debug uniquement, sans exposer de données sensibles
  if (process.env.DEBUG === "true") {
    console.log("Middleware:", {
      pathname,
      hasToken: !!token,
    });
  }

  // Permettre l'accès à toutes les routes API sans restrictions
  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  // Permettre l'accès aux fichiers statiques et uploads
  if (pathname.startsWith("/_next/") || pathname.startsWith("/uploads/")) {
    return NextResponse.next();
  }

  // Un jeton invalide ou expiré est effacé, et le visiteur garde sa page
  const isAuthenticated = !!(token && (await verifyTokenEdge(token)));
  const respond = (response) => {
    if (token && !isAuthenticated) response.cookies.delete("token");
    return response;
  };

  // Permettre l'accès aux routes publiques
  if (
    publicRoutes.some(
      (route) => pathname === route || pathname.startsWith(route + "/"),
    )
  ) {
    return respond(NextResponse.next());
  }

  // Rediriger vers login si route protégée et non authentifié
  if (
    protectedRoutes.some((route) => pathname.startsWith(route)) &&
    !isAuthenticated
  ) {
    const loginUrl = new URL(ROUTES.LOGIN, request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return respond(NextResponse.redirect(loginUrl));
  }

  // Rediriger vers l'accueil si route d'auth et déjà authentifié
  if (
    authRoutes.some((route) => pathname.startsWith(route)) &&
    isAuthenticated
  ) {
    return NextResponse.redirect(new URL(ROUTES.HOME, request.url));
  }

  return respond(NextResponse.next());
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     * - uploads (uploaded files)
     */
    "/((?!_next/static|_next/image|favicon.ico|public|uploads).*)",
  ],
};
