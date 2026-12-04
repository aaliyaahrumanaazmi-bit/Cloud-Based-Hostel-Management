/**
 * Centralized API Client
 * Security: Never reads or writes JWTs in localStorage/sessionStorage.
 * Authentication relies solely on httpOnly cookies sent via credentials: 'include'.
 */

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export async function apiRequest(path, options = {}) {
  const { body, headers = {}, isFormData = false, ...rest } = options;

  const config = {
    credentials: 'include', // Sends httpOnly JWT cookie automatically
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    ...rest,
  };

  if (body !== undefined) {
    config.body = isFormData ? body : JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${path}`, config);
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      (typeof data === 'object' && data?.message) || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.details = typeof data === 'object' ? data?.errors : null;
    throw error;
  }

  return data;
}
