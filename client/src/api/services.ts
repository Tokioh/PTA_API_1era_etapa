import { httpClient } from './httpClient';
import type {
  AuthPayload,
  CreateOrderInput,
  CreateProductInput,
  DeleteResult,
  HealthStatus,
  LoginInput,
  Order,
  Product,
  ProductQueryParams,
  RegisterInput,
  Role,
  UpdateOrderInput,
  UpdateProductInput,
  User,
} from '../types/api';

export const healthApi = {
  check: () => httpClient.get<HealthStatus>('/health', { auth: false }),
};

export const authApi = {
  login: (credentials: LoginInput) =>
    httpClient.post<AuthPayload>('/auth/login', credentials, { auth: false }),
  register: (payload: RegisterInput) =>
    httpClient.post<AuthPayload>('/auth/register', payload, { auth: false }),
  profile: () => httpClient.get<User>('/auth/profile'),
};

export const productsApi = {
  list: (query?: ProductQueryParams) =>
    httpClient.get<Product[]>('/products', {
      auth: false,
      query: query
        ? {
            search: query.search,
            category: query.category,
            isAvailable: query.isAvailable,
            page: query.page,
            limit: query.limit,
          }
        : undefined,
    }),
  getById: (id: string) =>
    httpClient.get<Product>(`/products/${encodeURIComponent(id)}`, {
      auth: false,
    }),
  create: (payload: CreateProductInput) =>
    httpClient.post<Product>('/products', payload),
  update: (id: string, payload: UpdateProductInput) =>
    httpClient.patch<Product>(`/products/${encodeURIComponent(id)}`, payload),
  remove: (id: string) =>
    httpClient.delete<DeleteResult>(`/products/${encodeURIComponent(id)}`),
};

export const ordersApi = {
  list: () => httpClient.get<Order[]>('/orders'),
  getById: (id: string) =>
    httpClient.get<Order>(`/orders/${encodeURIComponent(id)}`),
  create: (payload: CreateOrderInput) =>
    httpClient.post<Order>('/orders', payload),
  update: (id: string, payload: UpdateOrderInput) =>
    httpClient.patch<Order>(`/orders/${encodeURIComponent(id)}`, payload),
  remove: (id: string) =>
    httpClient.delete<DeleteResult>(`/orders/${encodeURIComponent(id)}`),
};

export const usersApi = {
  list: () => httpClient.get<User[]>('/users'),
  getById: (id: string) =>
    httpClient.get<User>(`/users/${encodeURIComponent(id)}`),
  updateRole: (id: string, role: Role) =>
    httpClient.patch<User>(`/users/${encodeURIComponent(id)}/role`, { role }),
  remove: (id: string) =>
    httpClient.delete<DeleteResult>(`/users/${encodeURIComponent(id)}`),
};
