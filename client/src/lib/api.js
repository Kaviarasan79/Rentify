const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const API_ORIGIN = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;

export function getToken() {
  return localStorage.getItem('rentify_token') || '';
}

export function setSession(token) {
  if (token) {
    localStorage.setItem('rentify_token', token);
  } else {
    localStorage.removeItem('rentify_token');
  }
}

export function buildImageUrl(url) {
  if (!url) {
    return '';
  }

  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }

  return `${API_ORIGIN}${url}`;
}

export async function apiRequest(path, options = {}) {
  const token = options.token || getToken();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_URL}${path}`, {
    method: options.method || 'GET',
    headers,
    body:
      options.body == null
        ? undefined
        : isFormData
          ? options.body
          : typeof options.body === 'string'
            ? options.body
            : JSON.stringify(options.body)
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export { API_URL };
