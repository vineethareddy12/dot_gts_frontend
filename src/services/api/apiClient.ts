import {notifyDataChanged} from '@/lib/liveData';
/**
 * Centralized API Client for GTSInfo Platform
 * All services (Auth, Employees, Jobs, ID Cards, etc.) use this client exclusively.
 */

export interface ApiErrorResponse {
  message: string;
  statusCode: number;
  errors?: Record<string, string[]>;
}

export class ApiError extends Error {
  statusCode: number;
  errors?: Record<string, string[]>;

  constructor(message: string, statusCode: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  responseType: 'json' | 'blob' = 'json',
): Promise<T> {
  const url = `${BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers: HeadersInit = {
    ...options.headers,
  };

  // If body is NOT FormData, set application/json
  if (!(options.body instanceof FormData)) {
    (headers as Record<string, string>)['Content-Type'] = 'application/json';
  }

  // Inject Authorization token if present in localStorage / browser
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('gts_admin_token') || localStorage.getItem('gts_auth_token');
    if (token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
    }
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let errorMessage = 'An error occurred while processing your request.';
      let errorDetails: Record<string, string[]> | undefined;

      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
        errorDetails = errorData.errors;
      } catch {
        errorMessage = `HTTP error ${response.status}: ${response.statusText}`;
      }

      // Handle 401 Unauthorized redirect if in browser
      if (response.status === 401 && typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
        localStorage.removeItem('gts_admin_token');
        localStorage.removeItem('gts_admin_user');
        localStorage.removeItem('gts_auth_token');
        document.cookie = 'gts_admin_session=; path=/; max-age=0; SameSite=Lax';
        if (!window.location.pathname.includes('/admin/login')) {
          window.location.href = '/admin/login';
        }
      }

      throw new ApiError(errorMessage, response.status, errorDetails);
    }

    if (options.method && options.method !== 'GET' && !endpoint.includes('/auth/')) notifyDataChanged();

    // Check if response is empty (204 No Content)
    if (response.status === 204) {
      return {} as T;
    }

    // Handle Blob/Stream downloads
    if (responseType === 'blob' || (options.headers && (options.headers as Record<string, string>)['Accept'] === 'application/pdf')) {
      return (await response.blob()) as unknown as T;
    }

    return await response.json();
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(
      error instanceof Error ? error.message : 'Network connection failed',
      0
    );
  }
}

export const apiClient = {
  get: <T>(endpoint: string, options?: RequestInit) => 
    request<T>(endpoint, { method: 'GET', ...options }),

  getBlob: (endpoint: string, options?: RequestInit) =>
    request<Blob>(endpoint, { method: 'GET', ...options }, 'blob'),

  post: <T>(endpoint: string, body?: unknown, options?: RequestInit) =>
    request<T>(endpoint, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
      ...options,
    }),

  put: <T>(endpoint: string, body?: unknown, options?: RequestInit) =>
    request<T>(endpoint, {
      method: 'PUT',
      body: body instanceof FormData ? body : JSON.stringify(body),
      ...options,
    }),

  patch: <T>(endpoint: string, body?: unknown, options?: RequestInit) =>
    request<T>(endpoint, {
      method: 'PATCH',
      body: body instanceof FormData ? body : JSON.stringify(body),
      ...options,
    }),

  delete: <T>(endpoint: string, options?: RequestInit) =>
    request<T>(endpoint, { method: 'DELETE', ...options }),
};
