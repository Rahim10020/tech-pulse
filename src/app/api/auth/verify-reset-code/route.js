import { NextResponse } from 'next/server';
import { getUserByEmail } from '@/lib/auth-db';
import { withRateLimit } from '@/lib/rate-limit';
import { checkResetCode } from '@/lib/password-reset';
export const runtime = 'nodejs';

async function verifyResetCodeHandler(request) {
    try {
        const { email, code } = await request.json();

        // Validation des données
        if (!email || !code || typeof email !== 'string') {
            return NextResponse.json(
                {
                    error: 'Email et code requis',
                    code: 'MISSING_DATA'
                },
                { status: 400 }
            );
        }

        // Validation du format du code (6 chiffres)
        if (!/^\d{6}$/.test(code)) {
            return NextResponse.json(
                {
                    error: 'Format de code invalide',
                    code: 'INVALID_CODE_FORMAT'
                },
                { status: 400 }
            );
        }

        // Le code n'est pas consommé ici : il servira à changer le mot de passe
        const user = await getUserByEmail(email);
        const codeId = user ? await checkResetCode(user.email, String(code)) : null;

        if (!codeId) {
            return NextResponse.json(
                {
                    error: 'Code invalide ou expiré',
                    code: 'INVALID_CODE'
                },
                { status: 400 }
            );
        }

        return NextResponse.json({
            success: true,
            message: 'Code vérifié avec succès',
            email: user.email
        });

    } catch (error) {
        console.error('Verify reset code error:', error);
        return NextResponse.json(
            {
                error: 'Erreur interne du serveur',
                code: 'INTERNAL_ERROR'
            },
            { status: 500 }
        );
    }
}

// ✅ APPLIQUER LE RATE LIMITING
export const POST = withRateLimit('reset-password')(verifyResetCodeHandler);
