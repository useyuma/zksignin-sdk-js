/**
 * Encrypted data structure with salt and IV
 */
export interface EncryptedData {
  encryptedData: Uint8Array;
  iv: Uint8Array;
  salt: Uint8Array;
}

/**
 * Authentication options configuration
 */
export interface AuthOptions {
  /** API base URL for authentication endpoints */
  apiUrl?: string;
  /** Number of PBKDF2 iterations (default: 100000) */
  iterations?: number;
  /** Key length in bits (default: 256) */
  keyLength?: number;
}

/**
 * User data structure
 */
export interface User {
  userCommitment: string;
  username?: string;
  name?: string;
  walletAddress?: string;
  createdAt: string;
  lastLoginAt?: string;
}

/**
 * Authentication session data
 */
export interface AuthSession extends User {
  sessionToken: string;
}

/**
 * Registration data
 */
export interface RegisterData {
  username: string;
  passphrase: string;
  name?: string;
}

/**
 * Login credentials
 */
export interface LoginCredentials {
  username: string;
  passphrase: string;
}

/**
 * Registration proof data
 */
export interface RegistrationProof {
  commitment: string;
  salt: string;
  proof: string;
  timestamp: string;
}

/**
 * Login proof data
 */
export interface LoginProof {
  proof: string;
}

/**
 * Passphrase validation result
 */
export interface PassphraseValidation {
  valid: boolean;
  strength?: 'weak' | 'medium' | 'strong';
  message: string;
}

/**
 * API response structure
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

/**
 * Auth context value for React
 */
export interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, passphrase: string) => Promise<User>;
  register: (username: string, passphrase: string, name?: string) => Promise<User>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<User>;
  getCurrentUser: () => User | null;
  refreshSession: () => Promise<void>;
}

