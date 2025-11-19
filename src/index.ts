/**
 * zksignin-sdk
 * 
 * Zero-Knowledge Authentication SDK
 * 
 * Core exports for vanilla JavaScript/TypeScript usage
 */

import { ZKAuth } from './ZKAuth';

export { ZKAuth } from './ZKAuth';
export type {
  AuthOptions,
  User,
  AuthSession,
  RegisterData,
  LoginCredentials,
  RegistrationProof,
  LoginProof,
  PassphraseValidation,
  ApiResponse,
} from './types';

export default ZKAuth;

