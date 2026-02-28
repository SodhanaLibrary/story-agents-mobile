import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  setUserId,
  clearUserId,
  initializeAuth,
  fetchWithAuth,
  fetchNoAuth,
  setAuthFailureHandler,
} from '../services/api';
import {
  useLoginEmail,
  useSignup,
  useVerifyEmail,
  useForgotPassword,
  useResetPassword,
  useChangePassword,
} from '../hooks/useAuthApi';

const AuthContext = createContext<AuthContextValue | null>(null);

const STORAGE_KEY = 'epic_woven_user';

// Role hierarchy for permission checking
const ROLE_HIERARCHY: Record<string, number> = {
  user: 1,
  'premium-user': 2,
  admin: 3,
  'super-admin': 4,
};

function hasRoleLevel(userRole: string, requiredRole: string): boolean {
  return (ROLE_HIERARCHY[userRole] ?? 0) >= (ROLE_HIERARCHY[requiredRole] ?? 0);
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const json = text ? JSON.parse(text) : {};
      msg = json.message ?? json.error ?? msg;
    } catch {
      if (text) msg = text;
    }
    throw new Error(msg);
  }
  return (text ? JSON.parse(text) : undefined) as T;
}

export interface DbUser {
  id: number;
  email?: string;
  name?: string;
  picture?: string;
  role?: string;
  plan?: string;
  emailVerified?: boolean;
}

export interface User {
  id?: number;
  email?: string;
  name?: string;
  picture?: string;
  exp?: number;
  role?: string;
  plan?: string;
  emailVerified?: boolean;
  dbUser?: DbUser;
}

export interface GoogleCredential {
  id: string;
  email: string;
  name: string;
  picture?: string;
}

export interface AuthContextValue {
  user: User | null;
  userId: number | null;
  loading: boolean;
  isAuthenticated: boolean;
  emailVerified: boolean;
  login: (credential: GoogleCredential) => Promise<User>;
  loginWithEmail: (email: string, password: string) => Promise<User>;
  signup: (email: string, name: string, password: string) => Promise<unknown>;
  verifyEmail: (token: string) => Promise<unknown>;
  forgotPassword: (email: string) => Promise<unknown>;
  resetPassword: (token: string, newPassword: string) => Promise<unknown>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<unknown>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  role: string;
  plan: string;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isPremium: boolean;
  isPro: boolean;
  hasRole: (requiredRole: string) => boolean;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const loginEmailMutation = useLoginEmail();
  const signupMutation = useSignup();
  const verifyEmailMutation = useVerifyEmail();
  const forgotPasswordMutation = useForgotPassword();
  const resetPasswordMutation = useResetPassword();
  const changePasswordMutation = useChangePassword();

  const persistUser = useCallback(async (u: User | null) => {
    if (u) {
      const id = u.id ?? u.dbUser?.id;
      if (id != null) {
        await setUserId(Number(id));
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(u));
      }
    } else {
      await clearUserId();
    }
  }, []);

  const verifySession = useCallback(async (): Promise<DbUser | false> => {
    try {
      const res = await fetchWithAuth('/api/v1/auth/verify');
      const data = await parseJsonResponse<{ valid?: boolean; user?: DbUser }>(res);
      return data.valid && data.user ? data.user : false;
    } catch (error) {
      console.error('Session verification failed:', error);
      return false;
    }
  }, []);

  useEffect(() => {
    const loadAndVerifyUser = async () => {
      try {
        await initializeAuth();
        const storedUser = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedUser) {
          const parsedUser = JSON.parse(storedUser) as User;
          const userId = parsedUser.id ?? parsedUser.dbUser?.id;
          const hasValidExp =
            !parsedUser.exp || (parsedUser.exp as number) * 1000 > Date.now();
          if (userId && hasValidExp) {
            const serverUser = await verifySession();
            if (serverUser) {
              const merged: User = {
                ...parsedUser,
                dbUser: { ...(parsedUser.dbUser ?? {}), ...serverUser },
              };
              setUser(merged);
              await persistUser(merged);
            } else {
              console.warn('Server session invalid, clearing local storage');
              await clearUserId();
            }
          } else {
            if (!userId || !hasValidExp) {
              await clearUserId();
            }
          }
        }
      } catch (error) {
        console.error('Failed to load user from storage:', error);
        await clearUserId();
      } finally {
        setLoading(false);
      }
    };

    loadAndVerifyUser();
  }, [verifySession, persistUser]);

  const login = useCallback(
    async (credential: GoogleCredential) => {
      const res = await fetchNoAuth('/api/v1/auth/google', {
        method: 'POST',
        body: JSON.stringify(credential),
      });
      const data = await parseJsonResponse<{ user?: DbUser }>(res);
      const merged: User = {
        ...credential,
        id: data.user?.id ?? Number(credential.id),
        dbUser: data.user ?? undefined,
      };
      setUser(merged);
      await persistUser(merged);
      return merged;
    },
    [persistUser],
  );

  const logout = useCallback(async () => {
    setUser(null);
    await clearUserId();
  }, []);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const userData = await loginEmailMutation.mutateAsync({ email, password });
      setUser(userData);
      await persistUser(userData);
      return userData;
    },
    [loginEmailMutation, persistUser],
  );

  const signup = useCallback(
    async (email: string, name: string, password: string) => {
      return signupMutation.mutateAsync({ email, name, password });
    },
    [signupMutation],
  );

  const verifyEmail = useCallback(
    async (token: string) => verifyEmailMutation.mutateAsync(token),
    [verifyEmailMutation],
  );

  const forgotPassword = useCallback(
    async (email: string) => forgotPasswordMutation.mutateAsync(email),
    [forgotPasswordMutation],
  );

  const resetPassword = useCallback(
    async (token: string, newPassword: string) =>
      resetPasswordMutation.mutateAsync({ token, newPassword }),
    [resetPasswordMutation],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!user?.id && !user?.dbUser?.id) throw new Error('Not logged in');
      return changePasswordMutation.mutateAsync({
        currentPassword,
        newPassword,
      });
    },
    [user, changePasswordMutation],
  );

  const refreshUser = useCallback(async () => {
    const userId = user?.id ?? user?.dbUser?.id;
    if (!userId) return;
    try {
      const res = await fetchWithAuth('/api/v1/users/me');
      const data = await parseJsonResponse<DbUser>(res);
      const updated: User = {
        ...user,
        dbUser: { ...(user?.dbUser ?? {}), ...data },
      };
      setUser(updated);
      await persistUser(updated);
    } catch (e) {
      console.error('Refresh user failed:', e);
    }
  }, [user, persistUser]);

  useEffect(() => {
    setAuthFailureHandler(logout);
    return () => setAuthFailureHandler(null);
  }, [logout]);

  const userRole = user?.dbUser?.role ?? user?.role ?? 'user';
  const userPlan = user?.dbUser?.plan ?? user?.plan ?? 'free';
  const emailVerified =
    (user?.dbUser?.emailVerified ?? user?.emailVerified) ?? false;

  const isAdmin = hasRoleLevel(userRole, 'admin');
  const isSuperAdmin = userRole === 'super-admin';
  const isPremium = hasRoleLevel(userRole, 'premium-user');
  const isPro = userPlan === 'pro';

  const value: AuthContextValue = {
    user,
    userId: user?.id ?? user?.dbUser?.id ?? null,
    loading,
    isAuthenticated: !!user,
    emailVerified,
    login,
    loginWithEmail,
    signup,
    verifyEmail,
    forgotPassword,
    resetPassword,
    changePassword,
    logout,
    refreshUser,
    role: userRole,
    plan: userPlan,
    isAdmin,
    isSuperAdmin,
    isPremium,
    isPro,
    hasRole: (requiredRole: string) => hasRoleLevel(userRole, requiredRole),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
