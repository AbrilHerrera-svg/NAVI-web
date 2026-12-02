import { apiFetch, clearTokens, setTokens } from '../../../lib/api';
import type { ProfileInfo } from '../../profile/types';

const PROFILE_STORAGE_KEY = 'navi_perfil';

interface LoginResponse {
  token: string;
  refreshToken: string;
  perfil: ProfileInfo;
}

// Valida correo y contraseña contra el backend (Firebase Auth) y guarda los tokens y el perfil.
export const login = async (email: string, password: string): Promise<ProfileInfo> => {
  const data = await apiFetch<LoginResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });

  setTokens({ token: data.token, refreshToken: data.refreshToken });
  localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(data.perfil));
  return data.perfil;
};

// Recupera el perfil guardado si el usuario recarga la página (F5)
export const getSavedProfile = (): ProfileInfo | null => {
  const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ProfileInfo;
  } catch {
    return null;
  }
};

export const recoverPassword = (email: string) =>
  apiFetch<{ mensaje: string }>('/auth/recover', {
    method: 'POST',
    body: { email },
    auth: false,
  });

export const logout = () => {
  clearTokens();
  localStorage.removeItem(PROFILE_STORAGE_KEY);
};

// Compatibilidad: menú, pedidos y ventas piden datos con peticionAuth(ruta, { method, body: string }).
// Por dentro usa el cliente único (apiFetch), que ya agrega el token y refresca la sesión.
export const peticionAuth = <T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: string } = {}
): Promise<T> =>
  apiFetch<T>(path, {
    method: options.method,
    body: options.body ? JSON.parse(options.body) : undefined,
  });