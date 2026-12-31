import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getUserByEmail } from '@/lib/auth-db';
import { withRateLimit } from '@/lib/rate-limit';
import { checkResetCode, consumeResetCode } from '@/lib/password-reset';
import { validatePassword } from '@/lib/validations';
export const runtime = 'nodejs';

const invalidCodeResponse = () => NextResponse.json(
    {
        error: 'Code invalide ou expiré',
        code: 'INVALID_CODE'
    },
    { status: 400 }
);

async function resetPasswordHandler(request) {
    try {
        const { email, code, password } = await request.json();

        // Validation des données
        if (!email || !code || !password || typeof email !== 'string' || typeof password !== 'string') {
            return NextResponse.json(
                {
                    error: 'Email, code et mot de passe requis',
                    code: 'MISSING_DATA'
                },
                { status: 400 }
            );
        }

        // Validation du mot de passe, avec les mêmes règles qu'à l'inscription
        const passwordValidation = validatePassword(password);
        if (!passwordValidation.isValid) {
            return NextResponse.json(
                {
                    error: passwordValidation.errors.join(', '),
                    code: 'WEAK_PASSWORD'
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

        // Vérifier le code
        const user = await getUserByEmail(email);
        const codeId = user ? await checkResetCode(user.email, String(code)) : null;
        if (!codeId) return invalidCodeResponse();

        // Enregistrer le nouveau mot de passe et consommer le code
        const hashedPassword = await bcrypt.hash(password, 12);
        const updated = await consumeResetCode(codeId, user.id, hashedPassword);
        if (!updated) return invalidCodeResponse();

        return NextResponse.json({
            success: true,
            message: 'Mot de passe mis à jour avec succès'
        });
    } catch (error) {
        console.error('Reset password error:', error);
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
export const POST = withRateLimit('reset-password')(resetPasswordHandler);
