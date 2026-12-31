// Authentication utilities
import { randomBytes, randomInt } from 'crypto';

/**
 * Generate a secure 6-digit code for password reset
 * @returns {string} 6-digit numeric code
 */
export function generatePasswordResetCode() {
    return randomInt(0, 1000000).toString().padStart(6, '0');
}

/**
 * Generate a secure token for password reset (fallback)
 * @returns {string} Random token
 */
export function generatePasswordResetToken() {
    return randomBytes(32).toString('hex');
}

/**
 * Check if a code/token has expired
 * @param {Date} expiresAt - Expiration date
 * @returns {boolean} True if expired
 */
export function isExpired(expiresAt) {
    return new Date() > new Date(expiresAt);
}

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} True if valid
 */
export function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Generate a unique username from email for OAuth users
 * @param {string} email - User's email
 * @returns {string} Generated username (letters, digits and _, 20 characters at most)
 */
export function generateUsernameFromEmail(email) {
    const baseUsername = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 13);
    return `${baseUsername}_${randomBytes(3).toString('hex')}`;
}

/**
 * Check if user is authenticated via OAuth
 * @param {Object} user - User object
 * @returns {boolean} True if OAuth user
 */
export function isOAuthUser(user) {
    return user?.provider && user.provider !== 'local';
}

/**
 * Get user authentication method
 * @param {Object} user - User object
 * @returns {string} Authentication method ('local', 'google', etc.)
 */
export function getAuthMethod(user) {
    return user?.provider || 'local';
}