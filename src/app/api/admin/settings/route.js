import { NextResponse } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { isAdmin } from '@/lib/auth-roles';
import { prisma } from '@/lib/prisma';
import { getSiteSettings } from '@/lib/site-settings';

// Réglages modifiables depuis le tableau de bord
const TEXT_SETTINGS = [
  'siteName', 'siteDescription', 'siteUrl',
  'contactEmail', 'contactPhone', 'contactAddress',
  'socialTwitter', 'socialLinkedin', 'socialGithub',
  'analyticsCode', 'seoTitle', 'seoDescription', 'seoKeywords'
];
const BOOLEAN_SETTINGS = ['maintenanceMode', 'allowComments', 'allowRegistration'];

// GET - Récupérer les paramètres du site
export async function GET(request) {
  try {
    // Vérifier l'authentification admin
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { error: 'Token d\'authentification requis' },
        { status: 401 }
      );
    }

    const decoded = await verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Token invalide' },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId }
    });

    if (!user || !isAdmin(user)) {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      );
    }

    const settings = await getSiteSettings();

    return NextResponse.json({
      settings
    });

  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des paramètres' },
      { status: 500 }
    );
  }
}

// PUT - Mettre à jour les paramètres du site
export async function PUT(request) {
  try {
    // Vérifier l'authentification admin
    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { error: 'Token d\'authentification requis' },
        { status: 401 }
      );
    }

    const decoded = await verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Token invalide' },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId }
    });

    if (!user || !isAdmin(user)) {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      );
    }

    const body = await request.json();

    // Ne garder que les réglages connus, avec le bon type
    const updateData = {};
    for (const field of TEXT_SETTINGS) {
      if (body[field] === undefined) continue;
      updateData[field] = typeof body[field] === 'string' ? body[field].trim() || null : null;
    }
    for (const field of BOOLEAN_SETTINGS) {
      if (typeof body[field] === 'boolean') updateData[field] = body[field];
    }
    // Le nom du site est obligatoire
    if (!updateData.siteName) delete updateData.siteName;

    const { id } = await getSiteSettings();
    const settings = await prisma.siteSettings.update({
      where: { id },
      data: updateData
    });

    return NextResponse.json({
      success: true,
      message: 'Paramètres mis à jour avec succès',
      settings
    });

  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour des paramètres' },
      { status: 500 }
    );
  }
}