export interface SignupRequest {
  email: string;
  name: string;
}
export interface ForgotPasswordRequest {
  action: 'request' | 'confirm';
  email: string;
  code?: string;
  newPassword?: string;
}
export interface AuthResponse {
  success: boolean;
  message: string;
  username?: string;
}
export interface ErrorResponse {
  error: string;
}
