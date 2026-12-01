import type { AuthAdapter, AuthUser } from "@/lib/auth/types";

const STORAGE_KEY = "pdfExtract.dev-session";

/**
 * Placeholder used until Auth.js + Google is integrated. It provides NO security:
 * it only lets the protected UI states be exercised during frontend development.
 * The backend must authorize every request on its own.
 */
export const developmentAuthAdapter: AuthAdapter = {
  isDevelopment: true,

  async getSession() {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  },

  async signIn() {
    const user: AuthUser = {
      id: "development-user",
      name: "Development User",
      email: "dev@localhost",
      image: null,
    };
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    return user;
  },

  async signOut() {
    window.sessionStorage.removeItem(STORAGE_KEY);
  },
};
