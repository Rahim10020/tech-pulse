// lib/password-reset.js - Codes de réinitialisation du mot de passe
import { prisma } from "@/lib/prisma";
import { generatePasswordResetCode } from "@/lib/auth-utils";

const CODE_LIFETIME_MS = 10 * 60 * 1000; // 10 minutes
const ONE_HOUR_MS = 60 * 60 * 1000;
const MAX_CODES_PER_HOUR = 5;

/**
 * Crée un nouveau code pour un compte et annule les précédents
 * @param {string} email - L'email exact du compte
 * @returns {Promise<string|null>} Le code, ou null si trop de codes ont été demandés
 */
export async function createResetCode(email) {
  const now = Date.now();
  const oneHourAgo = new Date(now - ONE_HOUR_MS);

  // Le code est unique dans la table : on libère ceux qui ne servent plus
  await prisma.passwordResetCode.deleteMany({
    where: { createdAt: { lt: oneHourAgo } },
  });

  const recentCodes = await prisma.passwordResetCode.count({
    where: { email, createdAt: { gte: oneHourAgo } },
  });
  if (recentCodes >= MAX_CODES_PER_HOUR) return null;

  await prisma.passwordResetCode.updateMany({
    where: { email, used: false },
    data: { used: true },
  });

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generatePasswordResetCode();
    try {
      await prisma.passwordResetCode.create({
        data: { code, email, expiresAt: new Date(now + CODE_LIFETIME_MS) },
      });
      return code;
    } catch (error) {
      // P2002 : ce code existe déjà pour un autre compte, on en tire un autre
      if (error.code !== "P2002") throw error;
    }
  }

  throw new Error("Impossible de générer un code unique");
}

/**
 * Vérifie un code. Chaque essai retire 2 minutes à la durée de vie du code,
 * il n'y a donc jamais plus de 5 essais possibles pour un même code.
 * @param {string} email - L'email exact du compte
 * @param {string} code - Le code saisi
 * @returns {Promise<number|null>} L'identifiant du code s'il est bon, sinon null
 */
export async function checkResetCode(email, code) {
  const activeCodes = await prisma.$queryRaw`
    UPDATE "password_reset_codes"
    SET "expiresAt" = "expiresAt" - interval '2 minutes'
    WHERE "email" = ${email}
      AND "used" = false
      AND "expiresAt" > (now() at time zone 'utc')
    RETURNING "id", "code"
  `;

  const match = activeCodes.find((activeCode) => activeCode.code === code);
  if (!match) return null;

  // Bon code : on redonne 10 minutes pour choisir le nouveau mot de passe
  await prisma.passwordResetCode.update({
    where: { id: match.id },
    data: { expiresAt: new Date(Date.now() + CODE_LIFETIME_MS) },
  });
  return match.id;
}

/**
 * Consomme un code vérifié et enregistre le nouveau mot de passe
 * @returns {Promise<boolean>} false si le code vient d'être utilisé ailleurs
 */
export async function consumeResetCode(codeId, userId, hashedPassword) {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.passwordResetCode.updateMany({
      where: { id: codeId, used: false },
      data: { used: true },
    });
    if (count !== 1) return false;

    await tx.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });
    return true;
  });
}
