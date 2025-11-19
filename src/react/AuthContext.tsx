import React, { createContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { ZKAuth } from '../ZKAuth';
import { AuthContextValue, User, AuthOptions } from '../types';

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
  options?: AuthOptions;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children, options = {} }) => {
  const [zkAuth] = useState(() => new ZKAuth(options));
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Initialize auth state from session
  useEffect(() => {
    const session = zkAuth.getSession();
    if (session) {
      const { sessionToken, ...userData } = session;
      setUser(userData);
      setIsAuthenticated(true);
    }
    setIsLoading(false);
  }, [zkAuth]);

  // Login function
  const login = useCallback(
    async (username: string, passphrase: string): Promise<User> => {
      const session = await zkAuth.login({ username, passphrase });
      zkAuth.saveSession(session);
      
      const { sessionToken, ...userData } = session;
      setUser(userData);
      setIsAuthenticated(true);
      
      return userData;
    },
    [zkAuth]
  );

  // Register function
  const register = useCallback(
    async (username: string, passphrase: string, name?: string): Promise<User> => {
      const session = await zkAuth.register({ username, passphrase, name });
      zkAuth.saveSession(session);
      
      const { sessionToken, ...userData } = session;
      setUser(userData);
      setIsAuthenticated(true);
      
      return userData;
    },
    [zkAuth]
  );

  // Logout function
  const logout = useCallback(async (): Promise<void> => {
    zkAuth.logout();
    setUser(null);
    setIsAuthenticated(false);
  }, [zkAuth]);

  // Update profile (placeholder - needs API endpoint)
  const updateProfile = useCallback(
    async (updates: Partial<User>): Promise<User> => {
      if (!user) {
        throw new Error('Not authenticated');
      }
      
      const updatedUser = { ...user, ...updates };
      setUser(updatedUser);
      
      return updatedUser;
    },
    [user]
  );

  // Get current user
  const getCurrentUser = useCallback((): User | null => {
    return user;
  }, [user]);

  // Refresh session (placeholder)
  const refreshSession = useCallback(async (): Promise<void> => {
    const session = zkAuth.getSession();
    if (session) {
      const { sessionToken, ...userData } = session;
      setUser(userData);
    }
  }, [zkAuth]);

  const value: AuthContextValue = {
    user,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    updateProfile,
    getCurrentUser,
    refreshSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

