// src/context/AuthContext.tsx
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from '../services/api';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is already logged in
    const token = localStorage.getItem('access_token');
    if (token) {
      // Fetch user info from token
      api.getCurrentUser()
        .then((result) => {
          if (result.data) {
            setUser({
              id: result.data.id,
              name: result.data.name,
              email: result.data.email,
              role: result.data.role,
            });
          }
          setLoading(false);
        })
        .catch(() => {
          // Token invalid, clear it
          api.logout();
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const result = await api.login(email, password);
      if (result.data && result.data.access_token) {
        // Fetch user info after successful login
        try {
          const userResult = await api.getCurrentUser();
          if (userResult.data) {
            setUser({
              id: userResult.data.id,
              name: userResult.data.name,
              email: userResult.data.email,
              role: userResult.data.role,
            });
            return { success: true };
          }
        } catch (userError) {
          console.warn('Could not fetch user info, using fallback:', userError);
        }
        // Fallback: Login succeeded but couldn't fetch user info
        setUser({
          id: 0,
          name: email.split('@')[0],
          email,
          role: 'student',
        });
        return { success: true };
      } else {
        return { success: false, error: result.error || 'Login failed' };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Login failed' };
    }
  };

  const register = async (name: string, email: string, password: string) => {
    try {
      const result = await api.register(name, email, password);
      if (result.data) {
        // Auto-login after registration
        const loginResult = await login(email, password);
        if (loginResult.success) {
          return { success: true };
        } else {
          // Registration succeeded but login failed
          return { success: false, error: 'Registration successful but login failed. Please try logging in.' };
        }
      } else {
        return { success: false, error: result.error || 'Registration failed' };
      }
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Registration failed' };
    }
  };

  const logout = () => {
    api.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

