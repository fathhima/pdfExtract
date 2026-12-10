/** Mirrors the shape of an Auth.js `session.user`. */
export interface AuthUser {
  id: string
  name: string
  email: string
  image?: string | null
}

export interface AuthSession {
  user: AuthUser | null
  status: 'loading' | 'authenticated' | 'unauthenticated'
}
