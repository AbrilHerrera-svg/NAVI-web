import type { ProfileInfo } from "../profile/types";

// Lo que responde POST /api/auth/login
export interface LoginResponse {
  token: string;
  refreshToken: string;
  expiresIn: number; // segundos de vida del token
  perfil: ProfileInfo;
}

