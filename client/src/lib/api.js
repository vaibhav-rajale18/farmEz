const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export class ApiClientError extends Error {
  constructor(message, code = 'UNKNOWN_ERROR', status = 0) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
  }
}

let getAccessToken = () => null;
let refreshHandler = async () => null;
let onAuthFailure = () => {};

let inflightRefreshPromise = null;

export const configureApiAuth = ({ getToken, onRefresh, onLogout }) => {
  getAccessToken = getToken;
  refreshHandler = onRefresh;
  onAuthFailure = onLogout;
};

const runSingleFlightRefresh = async () => {
  if (!inflightRefreshPromise) {
    inflightRefreshPromise = Promise.resolve()
      .then(() => refreshHandler())
      .finally(() => {
        inflightRefreshPromise = null;
      });
  }
  return inflightRefreshPromise;
};

const parseResponse = async (response) => {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  const text = await response.text();
  return {
    success: response.ok,
    message: text || response.statusText || 'Unexpected response',
    code: response.ok ? undefined : 'NON_JSON_ERROR',
  };
};

export const apiRequest = async (path, options = {}) => {
  const {
    method = 'GET',
    body,
    headers = {},
    skipAuth = false,
    _retried = false,
  } = options;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const token = getAccessToken();
  if (!skipAuth && token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiClientError(
      'Unable to reach the FarmEZ server. Please check your connection.',
      'NETWORK_ERROR',
      0
    );
  }

  const payload = await parseResponse(response);

  if (
    response.status === 401 &&
    !skipAuth &&
    !_retried &&
    path !== '/auth/login' &&
    path !== '/auth/register' &&
    path !== '/auth/refresh'
  ) {
    const newToken = await runSingleFlightRefresh();
    if (newToken) {
      return apiRequest(path, { ...options, _retried: true });
    }
    onAuthFailure();
  }

  if (!response.ok || payload?.success === false) {
    throw new ApiClientError(
      payload?.message || 'Request failed. Please try again.',
      payload?.code || 'REQUEST_FAILED',
      response.status
    );
  }

  return payload;
};

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body }),
  patch: (path, body, options) => apiRequest(path, { ...options, method: 'PATCH', body }),
  put: (path, body, options) => apiRequest(path, { ...options, method: 'PUT', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
};
