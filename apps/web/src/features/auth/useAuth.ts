import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchAuthProviders,
  fetchCurrentUser,
  loginAsDemo,
  loginWithEmail,
  logoutSession,
  signupWithEmail,
} from './api';

export const AUTH_QUERY_KEY = ['auth', 'me'] as const;

export function useAuth() {
  const queryClient = useQueryClient();

  const {
    data: user = null,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: fetchCurrentUser,
    staleTime: 60 * 1000,
  });

  const loginMutation = useMutation({
    mutationFn: loginWithEmail,
    onSuccess: (nextUser) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, nextUser);
    },
  });

  const demoLoginMutation = useMutation({
    mutationFn: loginAsDemo,
    onSuccess: (nextUser) => {
      queryClient.clear();
      queryClient.setQueryData(AUTH_QUERY_KEY, nextUser);
    },
  });

  const signupMutation = useMutation({
    mutationFn: signupWithEmail,
    onSuccess: (nextUser) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, nextUser);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: logoutSession,
    onSuccess: () => {
      queryClient.clear();
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
    },
  });

  return {
    user,
    isLoading,
    isError,
    refetch,
    login: loginMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    demoLogin: demoLoginMutation.mutateAsync,
    isDemoLoggingIn: demoLoginMutation.isPending,
    signup: signupMutation.mutateAsync,
    isSigningUp: signupMutation.isPending,
    logout: logoutMutation.mutateAsync,
    isLoggingOut: logoutMutation.isPending,
  };
}

export function useAuthProviders() {
  return useQuery({
    queryKey: ['auth', 'providers'],
    queryFn: fetchAuthProviders,
    staleTime: 5 * 60 * 1000,
  });
}
