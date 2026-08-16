/**
 * Espejo exacto de los DTOs reales del backend (ver
 * backend/GrupoMerpes.Api/Dtos/Auth/*.cs, Stage 3). Ninguna propiedad se inventó
 * aquí: si el backend no la tiene, el frontend tampoco.
 */

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: UserResponse;
}
