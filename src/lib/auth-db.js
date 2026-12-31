// lib/auth-db.js - Corrections pour inclure le rôle partout
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { normalizeWebsite, safeImageUrl } from "@/lib/sanitize";

// Même forme pour tous les emails : sans espace et en minuscules
export function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

// Retrouver l'identifiant d'un compte par email, sans tenir compte des majuscules
// (les anciens comptes ont pu être enregistrés avec des majuscules)
async function findUserIdByEmail(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;

  const [user] = await prisma.$queryRaw`
    SELECT "id" FROM "users"
    WHERE lower("email") = ${normalized}
    ORDER BY ("email" = ${normalized}) DESC, "id" ASC
    LIMIT 1
  `;
  return user?.id ?? null;
}

// Créer un nouvel utilisateur avec rôle par défaut
export async function createUser(userData) {
  try {
    const { username, password } = userData;
    const email = normalizeEmail(userData.email);

    // Vérifier si l'email existe déjà
    if (await findUserIdByEmail(email)) {
      return { success: false, error: "Cet email est déjà utilisé" };
    }

    // Vérifier si le username existe déjà
    const existingUsername = await prisma.user.findUnique({
      where: { username },
    });

    if (existingUsername) {
      return { success: false, error: "Ce nom d'utilisateur est déjà pris" };
    }

    // Hacher le mot de passe
    const hashedPassword = await bcrypt.hash(password, 12);

    // Créer l'utilisateur AVEC un rôle par défaut
    const user = await prisma.user.create({
      data: {
        username,
        email,
        password: hashedPassword,
        role: "reader", // Rôle par défaut
      },
      select: {
        id: true,
        username: true,
        email: true,
        bio: true,
        avatar: true,
        joinedAt: true,
        role: true, // Inclure le rôle dans la réponse
      },
    });

    return { success: true, user };
  } catch (error) {
    console.error("Error creating user:", error);
    return { success: false, error: "Erreur lors de la création du compte" };
  }
}

// Vérifier les identifiants
export async function verifyCredentials(email, password) {
  try {
    const userId = await findUserIdByEmail(email);
    if (!userId) {
      return { success: false, error: "Identifiants invalides" };
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        password: true,
        bio: true,
        avatar: true,
        joinedAt: true,
        role: true, // Toujours inclure le rôle
      },
    });

    // Un compte créé avec Google n'a pas de mot de passe
    const isPasswordValid =
      !!user?.password && (await bcrypt.compare(password, user.password));

    if (!isPasswordValid) {
      return { success: false, error: "Identifiants invalides" };
    }

    //  Retourner l'utilisateur sans le mot de passe MAIS avec le rôle
    const { password: _, ...userWithoutPassword } = user;

    return { success: true, user: userWithoutPassword };
  } catch (error) {
    console.error("❌ Error verifying credentials:", error);
    return { success: false, error: "Erreur lors de la connexion" };
  }
}

// Récupérer un utilisateur par son ID avec le rôle
export async function getUserById(userId) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: parseInt(userId) },
      select: {
        id: true,
        username: true,
        email: true,
        bio: true,
        avatar: true,
        joinedAt: true,
        location: true,
        website: true,
        twitter: true,
        linkedin: true,
        github: true,
        role: true, // Toujours inclure le rôle
        createdAt: true,
        updatedAt: true,
      },
    });

    return user;
  } catch (error) {
    console.error("Error fetching user by ID:", error);
    return null;
  }
}

// Récupérer un utilisateur par son email avec le rôle
export async function getUserByEmail(email) {
  try {
    const userId = await findUserIdByEmail(email);
    if (!userId) return null;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        bio: true,
        avatar: true,
        joinedAt: true,
        location: true,
        website: true,
        twitter: true,
        linkedin: true,
        github: true,
        role: true,
      },
    });

    return user;
  } catch (error) {
    console.error("Error fetching user by email:", error);
    return null;
  }
}

// Champs du profil modifiables et leur longueur maximale en base
const PROFILE_FIELDS = {
  bio: 2000,
  location: 100,
  website: 255,
  twitter: 100,
  linkedin: 255,
  github: 255,
  avatar: 2000,
};

// Mettre à jour le profil utilisateur (garder le rôle dans la réponse)
export async function updateUserProfile(userId, profileData) {
  try {
    // Filtrer les champs autorisés pour la mise à jour
    // Un champ vidé par l'utilisateur est bien effacé (null)
    const allowedFields = {};
    for (const [field, maxLength] of Object.entries(PROFILE_FIELDS)) {
      const value = profileData[field];
      if (value === undefined) continue;

      const text = typeof value === "string" ? value.trim() : "";
      if (text.length > maxLength) {
        return {
          success: false,
          error: `Un des champs est trop long (${maxLength} caractères maximum)`,
        };
      }
      allowedFields[field] = text || null;
    }

    if (allowedFields.website) {
      allowedFields.website = normalizeWebsite(allowedFields.website);
      if (!allowedFields.website) {
        return { success: false, error: "L'adresse du site web est invalide" };
      }
    }

    if (allowedFields.avatar) {
      allowedFields.avatar = safeImageUrl(allowedFields.avatar);
    }

    const user = await prisma.user.update({
      where: { id: parseInt(userId) },
      data: allowedFields,
      select: {
        id: true,
        username: true,
        email: true,
        bio: true,
        avatar: true,
        joinedAt: true,
        location: true,
        website: true,
        twitter: true,
        linkedin: true,
        github: true,
        role: true, // inclure le rôle dans la réponse
      },
    });

    return { success: true, user };
  } catch (error) {
    console.error("Error updating user profile:", error);
    return { success: false, error: "Erreur lors de la mise à jour du profil" };
  }
}

// Les autres fonctions restent identiques...
export async function changeUserPassword(userId, currentPassword, newPassword) {
  try {
    // Récupérer l'utilisateur avec le mot de passe
    const user = await prisma.user.findUnique({
      where: { id: parseInt(userId) },
      select: {
        id: true,
        password: true,
      },
    });

    if (!user) {
      return { success: false, error: "Utilisateur non trouvé" };
    }

    if (!user.password) {
      return {
        success: false,
        error:
          "Ce compte n'a pas encore de mot de passe. Utilisez « Mot de passe oublié » pour en créer un.",
      };
    }

    // Vérifier le mot de passe actuel
    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password,
    );

    if (!isCurrentPasswordValid) {
      return { success: false, error: "Mot de passe actuel incorrect" };
    }

    // Hacher le nouveau mot de passe
    const hashedNewPassword = await bcrypt.hash(newPassword, 12);

    // Mettre à jour le mot de passe
    await prisma.user.update({
      where: { id: parseInt(userId) },
      data: {
        password: hashedNewPassword,
      },
    });

    return { success: true, message: "Mot de passe mis à jour avec succès" };
  } catch (error) {
    console.error("Error changing password:", error);
    return {
      success: false,
      error: "Erreur lors du changement de mot de passe",
    };
  }
}

export async function isEmailAvailable(email, excludeUserId = null) {
  try {
    const existingUserId = await findUserIdByEmail(email);

    if (!existingUserId) {
      return true;
    }

    // Si on exclut un utilisateur (pour les mises à jour)
    if (excludeUserId && existingUserId === parseInt(excludeUserId)) {
      return true;
    }

    return false;
  } catch (error) {
    console.error("Error checking email availability:", error);
    return false;
  }
}

export async function isUsernameAvailable(username, excludeUserId = null) {
  try {
    const existingUser = await prisma.user.findUnique({
      where: { username },
    });

    if (!existingUser) {
      return true;
    }

    // Si on exclut un utilisateur (pour les mises à jour)
    if (excludeUserId && existingUser.id === parseInt(excludeUserId)) {
      return true;
    }

    return false;
  } catch (error) {
    console.error("Error checking username availability:", error);
    return false;
  }
}
