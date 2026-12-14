import type { ApiErrorResponse, ApiSuccessResponse } from '../types/api';

const DEFAULT_API_BASE_URL = 'http://localhost:3000/api/v1';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, '');

export const SWAGGER_DOCS_URL =
  import.meta.env.VITE_SWAGGER_URL ||
  `${API_BASE_URL.replace(/\/api\/v1$/, '')}/api/docs`;

const TOKEN_STORAGE_KEY = 'techstore_access_token';
const USER_STORAGE_KEY = 'techstore_user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export function getStoredUserRaw(): string | null {
  return localStorage.getItem(USER_STORAGE_KEY);
}

export function setStoredUserRaw(value: string | null): void {
  if (value) {
    localStorage.setItem(USER_STORAGE_KEY, value);
  } else {
    localStorage.removeItem(USER_STORAGE_KEY);
  }
}

const STATUS_DESCRIPTIONS: Record<number, { title: string; hint: string }> = {
  0: {
    title: 'Error de conexión con la API',
    hint: 'Verifica que el servidor NestJS esté activo y que CORS permita el origen del cliente.',
  },
  400: {
    title: 'Solicitud inválida (400 Bad Request)',
    hint: 'Revisa los datos enviados: la API rechazó la validación del formulario o una regla de negocio.',
  },
  401: {
    title: 'No autenticado (401 Unauthorized)',
    hint: 'Tus credenciales son incorrectas o tu sesión JWT expiró. Inicia sesión nuevamente.',
  },
  403: {
    title: 'Acceso denegado (403 Forbidden)',
    hint: 'Tu rol actual o la propiedad del recurso no permiten ejecutar esta operación.',
  },
  404: {
    title: 'Recurso no encontrado (404 Not Found)',
    hint: 'El registro solicitado no existe o fue eliminado.',
  },
  409: {
    title: 'Conflicto de datos (409 Conflict)',
    hint: 'Ya existe un registro con un valor único duplicado (por ejemplo, correo electrónico).',
  },
  500: {
    title: 'Error interno del servidor (500)',
    hint: 'Ocurrió un fallo inesperado en el backend. Revisa los logs del servidor.',
  },
};

export class ApiError extends Error {
  readonly statusCode: number;
  readonly errorName: string;
  readonly messages: string[];
  readonly path?: string;
  readonly timestamp?: string;
  readonly friendlyTitle: string;
  readonly friendlyHint: string;

  constructor(params: {
    statusCode: number;
    errorName: string;
    messages: string[];
    path?: string;
    timestamp?: string;
  }) {
    super(params.messages.join(' | ') || params.errorName);
    this.name = 'ApiError';
    this.statusCode = params.statusCode;
    this.errorName = params.errorName;
    this.messages = params.messages;
    this.path = params.path;
    this.timestamp = params.timestamp;

    const mapped = STATUS_DESCRIPTIONS[params.statusCode] ?? {
      title: `Error HTTP ${params.statusCode}`,
      hint: 'La API devolvió un error al procesar la solicitud.',
    };
    this.friendlyTitle = mapped.title;
    this.friendlyHint = mapped.hint;
  }
}

type UnauthorizedListener = () => void;
let unauthorizedListener: UnauthorizedListener | null = null;

export function setUnauthorizedListener(
  listener: UnauthorizedListener | null,
): void {
  unauthorizedListener = listener;
}

export interface HttpRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  auth?: boolean;
  signal?: AbortSignal;
}

function buildUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined | null>,
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

/**
 * Cliente HTTP centralizado basado en Fetch API.
 * Adjunta Bearer JWT, desenvuelve el envelope { success, data } de NestJS
 * y normaliza respuestas de error 400/401/403/404/409/500.
 */
export async function httpRequest<T>(
  path: string,
  options: HttpRequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, query, auth = true, signal } = options;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const token = auth ? getStoredToken() : null;
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch {
    throw new ApiError({
      statusCode: 0,
      errorName: 'NetworkError',
      messages: [
        `No se pudo conectar con ${API_BASE_URL}. Verifica que la API esté ejecutándose y que CORS esté configurado.`,
      ],
      path,
    });
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const errBody = payload as Partial<ApiErrorResponse> | null;
    const rawMsg = errBody?.message;
    const messages = Array.isArray(rawMsg)
      ? rawMsg.map(String)
      : typeof rawMsg === 'string' && rawMsg.trim().length > 0
        ? [rawMsg]
        : [`Error HTTP ${response.status} (${response.statusText || 'Sin detalle'})`];

    if (
      response.status === 401 &&
      auth &&
      token &&
      !path.startsWith('/auth/login') &&
      unauthorizedListener
    ) {
      unauthorizedListener();
    }

    throw new ApiError({
      statusCode: errBody?.statusCode ?? response.status,
      errorName: errBody?.error ?? response.statusText ?? 'HttpError',
      messages,
      path: errBody?.path ?? path,
      timestamp: errBody?.timestamp,
    });
  }

  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as ApiSuccessResponse<T>).data;
  }

  return payload as T;
}

export const httpClient = {
  get: <T>(path: string, options?: Omit<HttpRequestOptions, 'method' | 'body'>) =>
    httpRequest<T>(path, { ...options, method: 'GET' }),
  post: <T>(
    path: string,
    body?: unknown,
    options?: Omit<HttpRequestOptions, 'method' | 'body'>,
  ) => httpRequest<T>(path, { ...options, method: 'POST', body }),
  patch: <T>(
    path: string,
    body?: unknown,
    options?: Omit<HttpRequestOptions, 'method' | 'body'>,
  ) => httpRequest<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(
    path: string,
    options?: Omit<HttpRequestOptions, 'method' | 'body'>,
  ) => httpRequest<T>(path, { ...options, method: 'DELETE' }),
};
