import {
  AuthOptions,
  User,
  AuthSession,
  RegisterData,
  LoginCredentials,
  RegistrationProof,
  LoginProof,
  PassphraseValidation,
} from './types';

/**
 * ZKAuth - Zero-Knowledge Authentication Class
 * 
 * Core authentication library for zero-knowledge proof-based authentication.
 * Works in both browser and Node.js environments.
 */
export class ZKAuth {
  private apiUrl: string;
  private iterations: number;
  private keyLength: number;

  constructor(options: AuthOptions = {}) {
    this.apiUrl = options.apiUrl || "https://backend.yuma.onl/";
    this.iterations = options.iterations || 100000;
    this.keyLength = options.keyLength || 256;
  }

  /**
   * Generate random salt
   */
  private generateSalt(): Uint8Array {
    const salt = new Uint8Array(16);
    crypto.getRandomValues(salt);
    return salt;
  }

  /**
   * Derive key from passphrase using PBKDF2
   */
  private async deriveKey(
    passphrase: string,
    salt: Uint8Array
  ): Promise<Uint8Array> {
    const encoder = new TextEncoder();
    const passphraseKey = await crypto.subtle.importKey(
      'raw',
      encoder.encode(passphrase),
      'PBKDF2',
      false,
      ['deriveBits']
    );

    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: salt as BufferSource,
        iterations: this.iterations,
        hash: 'SHA-256',
      },
      passphraseKey,
      this.keyLength
    );

    return new Uint8Array(derivedBits);
  }

  /**
   * Create SHA-256 hash
   */
  private async createHash(data: Uint8Array): Promise<Uint8Array> {
    const hashBuffer = await crypto.subtle.digest('SHA-256', data as BufferSource);
    return new Uint8Array(hashBuffer);
  }

  /**
   * Convert bytes to hex string
   */
  private bytesToHex(bytes: Uint8Array): string {
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  /**
   * Convert hex string to bytes
   */
  private hexToBytes(hex: string): Uint8Array {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
      bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
    }
    return bytes;
  }

  /**
   * Create registration proof
   */
  async createRegistrationProof(
    passphrase: string,
    username: string = ''
  ): Promise<RegistrationProof> {
    if (!passphrase || passphrase.length < 8) {
      throw new Error('Passphrase must be at least 8 characters');
    }

    const salt = this.generateSalt();
    const derivedKey = await this.deriveKey(passphrase, salt);

    // Create commitment with timestamp
    const timestamp = new Date().getTime().toString();
    const encoder = new TextEncoder();
    const commitmentData = new Uint8Array([
      ...derivedKey,
      ...encoder.encode(timestamp),
    ]);
    const commitmentHash = await this.createHash(commitmentData);
    const commitment = this.bytesToHex(commitmentHash);

    // Create proof
    const proofData = new Uint8Array([
      ...derivedKey,
      ...commitmentHash,
      ...encoder.encode(username),
    ]);
    const proofHash = await this.createHash(proofData);
    const proof = this.bytesToHex(proofHash);

    return {
      commitment,
      salt: this.bytesToHex(salt),
      proof,
      timestamp,
    };
  }

  /**
   * Recreate commitment from passphrase and salt
   */
  async recreateCommitment(
    passphrase: string,
    saltHex: string,
    timestamp: string
  ): Promise<string> {
    const salt = this.hexToBytes(saltHex);
    const derivedKey = await this.deriveKey(passphrase, salt);

    const encoder = new TextEncoder();
    const commitmentData = new Uint8Array([
      ...derivedKey,
      ...encoder.encode(timestamp),
    ]);

    const commitmentHash = await this.createHash(commitmentData);
    return this.bytesToHex(commitmentHash);
  }

  /**
   * Create login proof
   */
  async createLoginProof(
    passphrase: string,
    saltHex: string,
    commitment: string
  ): Promise<LoginProof> {
    const salt = this.hexToBytes(saltHex);
    const derivedKey = await this.deriveKey(passphrase, salt);

    const commitmentBytes = this.hexToBytes(commitment);
    const proofData = new Uint8Array([...derivedKey, ...commitmentBytes]);
    const proofHash = await this.createHash(proofData);

    return {
      proof: this.bytesToHex(proofHash),
    };
  }

  /**
   * Validate passphrase strength
   */
  validatePassphrase(passphrase: string): PassphraseValidation {
    if (!passphrase) {
      return {
        valid: false,
        strength: 'weak',
        message: 'Passphrase is required',
      };
    }

    if (passphrase.length < 8) {
      return {
        valid: false,
        strength: 'weak',
        message: 'Passphrase must be at least 8 characters',
      };
    }

    let strength: 'weak' | 'medium' | 'strong' = 'weak';
    if (passphrase.length >= 12) {
      const hasUpper = /[A-Z]/.test(passphrase);
      const hasLower = /[a-z]/.test(passphrase);
      const hasNumber = /[0-9]/.test(passphrase);
      const hasSpecial = /[^A-Za-z0-9]/.test(passphrase);

      const criteriaCount = [hasUpper, hasLower, hasNumber, hasSpecial].filter(
        Boolean
      ).length;

      if (criteriaCount >= 3) {
        strength = 'strong';
      } else if (criteriaCount >= 2) {
        strength = 'medium';
      }
    } else if (passphrase.length >= 10) {
      strength = 'medium';
    }

    return {
      valid: true,
      strength,
      message: `Passphrase strength: ${strength}`,
    };
  }

  /**
   * Register a new user
   */
  async register(data: RegisterData): Promise<AuthSession> {
    const { username, passphrase, name } = data;

    // Create registration proof
    const { commitment, salt, proof, timestamp } =
      await this.createRegistrationProof(passphrase, username);

    // Send to server
    const response = await fetch(`${this.apiUrl}/api/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        commitment,
        salt,
        proof,
        username,
        name,
        timestamp,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Registration failed');
    }

    return {
      ...result.user,
      sessionToken: result.sessionToken,
    };
  }

  /**
   * Login with username and passphrase
   */
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const { username, passphrase } = credentials;

    // Get salt and timestamp from server
    const saltResponse = await fetch(
      `${this.apiUrl}/api/auth/salt/${username}`
    );

    if (!saltResponse.ok) {
      throw new Error('User not found');
    }

    const { salt, timestamp, commitment: serverCommitment } =
      await saltResponse.json();

    // Recreate commitment
    const recreatedCommitment = await this.recreateCommitment(
      passphrase,
      salt,
      timestamp
    );

    // Verify commitment matches
    if (recreatedCommitment !== serverCommitment) {
      throw new Error('Invalid passphrase');
    }

    // Generate login proof
    const { proof } = await this.createLoginProof(
      passphrase,
      salt,
      serverCommitment
    );

    // Login with server
    const response = await fetch(`${this.apiUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        commitment: serverCommitment,
        proof,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Login failed');
    }

    return {
      ...result.user,
      sessionToken: result.sessionToken,
    };
  }

  /**
   * Logout (client-side session clear)
   */
  logout(): void {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('zkauth_session');
    }
  }

  /**
   * Get current session
   */
  getSession(): AuthSession | null {
    if (typeof window !== 'undefined') {
      const session = sessionStorage.getItem('zkauth_session');
      return session ? JSON.parse(session) : null;
    }
    return null;
  }

  /**
   * Save session
   */
  saveSession(session: AuthSession): void {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('zkauth_session', JSON.stringify(session));
    }
  }

  /**
   * Check if authenticated
   */
  isAuthenticated(): boolean {
    return this.getSession() !== null;
  }

  /**
   * Get current user
   */
  getCurrentUser(): User | null {
    const session = this.getSession();
    if (!session) return null;

    const { sessionToken, ...user } = session;
    return user;
  }
}

export default ZKAuth;

