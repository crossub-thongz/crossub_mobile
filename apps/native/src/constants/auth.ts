export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

/**
 * The phone keeps a signed-in inspector until they sign out, or the server
 * rejects the refresh token. Backgrounding the app to take photos must not
 * end the session, and neither does reopening or updating the app.
 */
export const OFFLINE_FLUSH_TIMEOUT_MS = 45_000;

