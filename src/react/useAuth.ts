import { useContext } from 'react';
import { AuthContext } from './AuthContext';
import { AuthContextValue } from '../types';

/**
 * Custom hook to access authentication context
 * 
 * @returns Authentication state and functions
 * @throws Error if used outside AuthProvider
 */
export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};

export default useAuth;

