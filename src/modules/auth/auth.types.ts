export interface LoginInput {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface VerifyOtpInput {
  email: string;
  otp: string;
  rememberMe: boolean;
}

export interface ResendOtpInput {
  email: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  token: string;
  password: string;
  confirmPassword: string;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: string;
}

export interface AuthSession {
  id: string;
  userId: string;
  expiresAt: Date;
}

export interface LoginResult {
  requiresOtp: true;
  email: string;
  message: string;
}

export interface AuthResult {
  user: AuthUser;
  session: AuthSession;
  sessionToken: string;
}

export interface AuthApiResponse<T = null> {
  success: boolean;
  message: string;
  data?: T;
}

export interface OtpRecord {
  id: string;
  userId: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  consumedAt: Date | null;
  invalidatedAt: Date | null;
}

export interface PasswordResetRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
}

export interface SessionCookieOptions {
  rememberMe: boolean;
  expiresAt: Date;
}

export interface LoginInput {
  email: string;
  password: string;
  rememberMe: boolean;
  ipAddress?: string | null;
  userAgent?: string | null;
}