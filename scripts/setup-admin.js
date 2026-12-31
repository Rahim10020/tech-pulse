// scripts/setup-admin.js - Script pour configurer le compte admin
//
// Utilisation :
//   ADMIN_EMAIL=toi@exemple.com npm run setup-admin
//
// Variables facultatives : ADMIN_USERNAME, ADMIN_PASSWORD.
// Sans ADMIN_PASSWORD, un mot de passe aléatoire est créé et affiché une seule fois.
require("dotenv").config();
const { randomBytes } = require("crypto");
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function setupAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail) {
    console.error("❌ ADMIN_EMAIL manquant.");
    console.error(
      "   Exemple : ADMIN_EMAIL=toi@exemple.com npm run setup-admin",
    );
    process.exitCode = 1;
    return;
  }

  try {
    console.log("🚀 Configuration du compte administrateur...");

    let admin = await prisma.user.findFirst({
      where: { email: adminEmail },
    });

    if (admin) {
      // Mettre à jour le rôle si l'utilisateur existe
      admin = await prisma.user.update({
        where: { id: admin.id },
        data: { role: "admin" },
      });
      console.log("✅ Compte existant mis à jour avec le rôle admin");
    } else {
      const password =
        process.env.ADMIN_PASSWORD || `${randomBytes(12).toString("base64url")}aA1`;

      admin = await prisma.user.create({
        data: {
          username: process.env.ADMIN_USERNAME || "admin",
          email: adminEmail,
          password: await bcrypt.hash(password, 12),
          role: "admin",
          joinedAt: new Date(),
        },
      });
      console.log("✅ Compte administrateur créé avec succès");
      if (!process.env.ADMIN_PASSWORD) {
        console.log(`🔑 Mot de passe temporaire : ${password}`);
        console.log("   Il ne sera plus affiché. Change-le dès ta première connexion.");
      }
    }

    console.log("\n📋 Compte admin :");
    console.log(`   Email : ${admin.email}`);
    console.log(`   Nom d'utilisateur : ${admin.username}`);
    console.log(`   Rôle : ${admin.role}`);
    console.log("\n📝 Connecte-toi sur /login, puis ouvre /admin/dashboard");
  } catch (error) {
    console.error("❌ Erreur lors de la configuration:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

// Exécuter le script
setupAdmin();
