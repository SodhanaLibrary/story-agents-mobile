import { useMutation } from '@tanstack/react-query';
import { fetchNoAuth, fetchWithAuth } from '../services/api';

export const authKeys = { all: ['auth'] };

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

export function useLoginEmail() {
  return useMutation({
    mutationKey: [...authKeys.all, 'login'],
    mutationFn: async ({
      email,
      password,
    }: {
      email: string;
      password: string;
    }) => {
      const res = await fetchNoAuth('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await parseJsonResponse<{
        user: {
          id: number;
          email: string;
          name?: string;
          picture?: string;
        };
      }>(res);
      const dbUser = data.user;
      const exp = Math.floor(Date.now() / 1000) + 10 * 365 * 24 * 60 * 60;
      return {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        picture: dbUser.picture,
        dbUser: { ...dbUser },
        exp,
      };
    },
  });
}

export function useSignup() {
  return useMutation({
    mutationKey: [...authKeys.all, 'signup'],
    mutationFn: ({
      email,
      name,
      password,
    }: {
      email: string;
      name: string;
      password: string;
    }) =>
      fetchNoAuth('/api/v1/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          name: (name || '').trim() || undefined,
          password,
        }),
      }).then((res) => parseJsonResponse(res)),
  });
}

export function useVerifyEmail() {
  return useMutation({
    mutationKey: [...authKeys.all, 'verifyEmail'],
    mutationFn: (token: string) =>
      fetchNoAuth(
        `/api/v1/auth/verify-email?token=${encodeURIComponent(token)}`,
      ).then((res) => parseJsonResponse(res)),
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationKey: [...authKeys.all, 'forgotPassword'],
    mutationFn: (email: string) =>
      fetchNoAuth('/api/v1/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim() }),
      }).then((res) => parseJsonResponse(res)),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationKey: [...authKeys.all, 'resetPassword'],
    mutationFn: ({
      token,
      newPassword,
    }: {
      token: string;
      newPassword: string;
    }) =>
      fetchNoAuth('/api/v1/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      }).then((res) => parseJsonResponse(res)),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationKey: [...authKeys.all, 'changePassword'],
    mutationFn: ({
      currentPassword,
      newPassword,
    }: {
      currentPassword: string;
      newPassword: string;
    }) =>
      fetchWithAuth('/api/v1/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      }).then((res) => parseJsonResponse(res)),
  });
}
