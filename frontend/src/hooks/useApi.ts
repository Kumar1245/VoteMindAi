import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  ApiResponse,
  Candidate,
  CopilotAnswer,
  CopilotStatus,
  DashboardOverview,
  LoginInput,
  LoginResponse,
  MobileOtpRequestResponse,
  MobileOtpVerifyInput,
  RegisterInput,
} from '@/types';

export function useRequestMobileOtp() {
  return useMutation({
    mutationFn: async (mobile: string) => {
      const { data } = await api.post<ApiResponse<MobileOtpRequestResponse>>('/auth/mobile-otp/request', { mobile });
      return data.data;
    },
  });
}

export function useVerifyMobileOtp() {
  return useMutation({
    mutationFn: async (input: MobileOtpVerifyInput) => {
      const { data } = await api.post<ApiResponse<{ mobileVerificationToken: string }>>('/auth/mobile-otp/verify', input);
      return data.data;
    },
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: async (input: RegisterInput) => {
      const { data } = await api.post<ApiResponse<LoginResponse>>('/auth/register', input);
      return data.data;
    },
  });
}

export function useLogin() {
  return useMutation({
    mutationFn: async (input: LoginInput) => {
      const { data } = await api.post<ApiResponse<LoginResponse>>('/auth/login', input);
      return data.data;
    },
  });
}

export function useCandidates(search = '') {
  return useQuery({
    queryKey: ['candidates', search],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Candidate[]>>('/candidates', { params: { search: search || undefined } });
      return data.data;
    },
    refetchInterval: 60_000,
  });
}

export function useCandidate(id: string) {
  return useQuery({
    queryKey: ['candidate', id],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Candidate>>(`/candidates/${id}`);
      return data.data;
    },
    enabled: Boolean(id),
  });
}

export function useDashboardOverview() {
  return useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<DashboardOverview>>('/analytics/overview');
      return data.data;
    },
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
}

export function useCopilotAsk() {
  return useMutation({
    mutationFn: async (question: string) => {
      const { data } = await api.post<ApiResponse<CopilotAnswer>>('/chat/ask', { question });
      return data.data;
    },
  });
}

export function useCopilotStatus() {
  return useQuery({
    queryKey: ['copilot', 'status'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<CopilotStatus>>('/chat/status');
      return data.data;
    },
    staleTime: 60_000,
  });
}
