import { NextResponse } from 'next/server';
import { getUserByEmail } from '@/lib/auth-db';
import { withRateLimit } from '@/lib/rate-limit';
import { sendPasswordResetEmail } from '@/lib/email';
import { createResetCode } from '@/lib/password-reset';
import { validateEmail } from '@/lib/validations';
export const runtime = 'nodejs';

async function forgotPasswordHandler(request) {
    try {
        const { email } = await request.json();

        // Validation des données
        if (!email || typeof email !== 'string') {
            return NextResponse.json(
                {
                    error: 'Email requis',
                    code: 'MISSING_EMAIL'
                },
                { status: 400 }
            );
        }

        if (!validateEmail(email.trim())) {
            return NextResponse.json(
                {
                    error: 'Format d\'email invalide',
                    code: 'INVALID_EMAIL'
                },
                { status: 400 }
            );
        }

        const user = await getUserByEmail(email);
        const resetCode = user ? await createResetCode(user.email) : null;

        if (resetCode) {
            try {
                await sendPasswordResetEmail(user.email, resetCode);
            } catch (emailError) {
                // La réponse reste la même pour ne pas révéler si le compte existe
                console.error('Password reset email not sent:', emailError.message);
            }
        }

        return NextResponse.json({
            success: true,
            // Même réponse que le compte existe ou non
            message: 'Si cet email est associé à un compte, un code de réinitialisation a été envoyé.',
            // En développement, retourner aussi le code pour faciliter les tests
            resetCode: process.env.NODE_ENV === 'development' && resetCode ? resetCode : undefined
        });
    } catch (error) {
        console.error('Forgot password error:', error);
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
export const POST = withRateLimit('forgot-password')(forgotPasswordHandler);
