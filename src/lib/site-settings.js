// lib/site-settings.js - Lecture des réglages du site côté serveur
import { prisma } from "@/lib/prisma";

const DEFAULT_SETTINGS = {
  siteName: "pixelpulse",
  siteDescription: "Blog technologique moderne",
  allowComments: true,
  allowRegistration: true,
  maintenanceMode: false,
};

/**
 * Récupère les réglages du site, en les créant au premier appel
 * @returns {Promise<Object>} Les réglages
 */
export async function getSiteSettings() {
  const settings = await prisma.siteSettings.findFirst();
  return settings || prisma.siteSettings.create({ data: DEFAULT_SETTINGS });
}
