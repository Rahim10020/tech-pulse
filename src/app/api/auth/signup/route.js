import { NextResponse } from "next/server";
import { createToken } from "@/lib/auth";
import { createUser } from "@/lib/auth-db";
import { withRateLimit } from "@/lib/rate-limit";
import { getSiteSettings } from "@/lib/site-settings";
import {
  validateEmail,
  validatePassword,
  validateUsername,
} from "@/lib/validations";

/**
 * POST /api/auth/signup
 * Creates a new user account.
 *
 * @param {Request} request - The request object containing user registration data in JSON body
 * @returns {NextResponse} Response with created user data and JWT token in httpOnly cookie
 *
 * Request body:
 * - username: string (required) - Unique username (3+ chars, alphanumeric + _)
 * - email: string (required) - Valid email address
 * - password: string (required) - Password (8+ characters, must contain uppercase, lowercase, and number)
 *
 * Response (success):
 * - success: boolean
 * - user: object - Created user data without password
 * - message: string
 *
 * Response (error):
 * - error: string
 * - code: string - Error code (MISSING_FIELDS, INVALID_EMAIL, INVALID_USERNAME, WEAK_PASSWORD, USER_CREATION_FAILED)
 *
 * Sets httpOnly cookie 'token' with JWT containing user info
 */
async function signupHandler(request) {
  try {
    const { username, email, password } = await request.json();

    // L'admin peut fermer les inscriptions dans les réglages du site
    const { allowRegistration } = await getSiteSettings();
    if (!allowRegistration) {
      return NextResponse.json(
        {
          error: "Les inscriptions sont fermées pour le moment",
          code: "REGISTRATION_CLOSED",
        },
        { status: 403 },
      );
    }

    // Validation des données
    if (
      ![username, email, password].every(
        (value) => typeof value === "string" && value,
      )
    ) {
      return NextResponse.json(
        {
          error: "Tous les champs sont requis",
          code: "MISSING_FIELDS",
        },
        { status: 400 },
      );
    }

    // Validation de l'email avec la fonction centralisée
    if (!validateEmail(email.trim())) {
      return NextResponse.json(
        {
          error: "Format d'email invalide",
          code: "INVALID_EMAIL",
        },
        { status: 400 },
      );
    }

    // Validation du username avec la fonction centralisée
    const usernameValidation = validateUsername(username);
    if (!usernameValidation.isValid) {
      return NextResponse.json(
        {
          error: usernameValidation.errors[0],
          code: "INVALID_USERNAME",
        },
        { status: 400 },
      );
    }

    // Validation du mot de passe avec la fonction centralisée
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return NextResponse.json(
        {
          error: passwordValidation.errors.join(", "),
          code: "WEAK_PASSWORD",
        },
        { status: 400 },
      );
    }

    // Créer l'utilisateur dans PostgreSQL
    const result = await createUser({
      username,
      email,
      password,
    });

    if (!result.success) {
      return NextResponse.json(
        {
          error: result.error,
          code: "USER_CREATION_FAILED",
        },
        { status: 400 },
      );
    }

    const user = result.user;

    // Créer le token JWT
    const token = await createToken({
      userId: user.id,
      email: user.email,
      username: user.username,
      role: user.role || "reader",
    });

    // Créer la réponse avec le token dans un cookie httpOnly
    const response = NextResponse.json({
      success: true,
      user,
      message: "Compte créé avec succès",
    });

    response.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60, // 7 jours
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      {
        error: "Erreur interne du serveur",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    );
  }
}

// ✅ APPLIQUER LE RATE LIMITING
export const POST = withRateLimit("signup")(signupHandler);
