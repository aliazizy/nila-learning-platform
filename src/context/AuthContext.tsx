import { createContext, useContext, useState, useEffect, ReactNode, FC } from 'react';
import { User, UserRole, LearnerProfile } from '../types/userManagement';

interface AuthContextType {
  user: User | null;
  sessionToken: string | null;
  activeProfile: LearnerProfile | null;
  isLoading: boolean;
  isDevMode: boolean;
  login: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: (idToken: string) => Promise<{ success: boolean; error?: string }>;
  switchDemoRole: (role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  setActiveProfile: (profile: LearnerProfile) => void;
  refreshUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const IS_DEV = import.meta.env.DEV;

// Development-only role presets (Disabled in production builds)
const DEV_DEMO_ACCOUNTS: Record<UserRole, string> = {
  pupil: 'alex.pupil@nila-tutor.co.uk',
  parent_guardian: 'sarah.parent@nila-tutor.co.uk',
  educator: 'eleanor.educator@nila-tutor.co.uk',
  administrator: 'admin@nila-tutor.co.uk',
};

export const AuthProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(() => localStorage.getItem('nila_session_token'));
  const [activeProfile, setActiveProfile] = useState<LearnerProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchCurrentUser = async (token: string) => {
    try {
      const res = await fetch('/api/v1/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        if (data.profiles && data.profiles.length > 0) {
          setActiveProfile(data.profiles[0]);
        }
      } else {
        localStorage.removeItem('nila_session_token');
        setSessionToken(null);
        setUser(null);
      }
    } catch (err) {
      console.error('Failed to fetch user session:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (sessionToken) {
      fetchCurrentUser(sessionToken);
    } else if (IS_DEV) {
      // In local development, auto-login as Pupil for testing
      switchDemoRole('pupil');
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, password?: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (res.ok && data.sessionToken) {
        setSessionToken(data.sessionToken);
        localStorage.setItem('nila_session_token', data.sessionToken);
        setUser(data.user);
        if (data.profiles && data.profiles.length > 0) {
          setActiveProfile(data.profiles[0]);
        }
        return { success: true, user: data.user };
      }
      return { success: false, error: data.error || 'Login failed' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async (idToken: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/v1/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json();
      if (res.ok && data.sessionToken) {
        setSessionToken(data.sessionToken);
        localStorage.setItem('nila_session_token', data.sessionToken);
        setUser(data.user);
        if (data.profiles && data.profiles.length > 0) {
          setActiveProfile(data.profiles[0]);
        }
        return { success: true, user: data.user };
      }
      return { success: false, error: data.error || 'Google login failed' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error' };
    } finally {
      setIsLoading(false);
    }
  };

  const switchDemoRole = async (role: UserRole) => {
    if (!IS_DEV) return;
    const demoEmail = DEV_DEMO_ACCOUNTS[role];
    // In dev mode, use development seed credential
    await login(demoEmail, 'NilaMaster2026!');
  };

  const logout = async () => {
    if (sessionToken) {
      try {
        await fetch('/api/v1/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
      } catch (err) {
        console.error('Logout error:', err);
      }
    }
    localStorage.removeItem('nila_session_token');
    setSessionToken(null);
    setUser(null);
    setActiveProfile(null);
  };

  const refreshUserData = async () => {
    if (sessionToken) {
      await fetchCurrentUser(sessionToken);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        sessionToken,
        activeProfile,
        isLoading,
        isDevMode: Boolean(IS_DEV),
        login,
        loginWithGoogle,
        switchDemoRole,
        logout,
        setActiveProfile,
        refreshUserData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
