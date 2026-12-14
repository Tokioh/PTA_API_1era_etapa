export type Role = 'admin' | 'customer';

export type OrderStatus = 'pending' | 'confirmed' | 'cancelled';

export interface ApiSuccessResponse<T> {
  success: true;
  statusCode: number;
  data: T;
  timestamp: string;
  path: string;
}

export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthPayload {
  user: User;
  access_token: string;
  token_type: 'Bearer';
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number | string;
  stock: number;
  sku: string;
  category: string;
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductQueryParams {
  search?: string;
  category?: string;
  isAvailable?: boolean;
  page?: number;
  limit?: number;
}

export interface CreateProductInput {
  name: string;
  description?: string;
  price: number;
  stock: number;
  sku: string;
  category?: string;
  isAvailable?: boolean;
}

export type UpdateProductInput = Partial<CreateProductInput>;

export interface Order {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  unitPrice: number | string;
  total: number | string;
  status: OrderStatus;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  product?: Product;
  user?: User;
}

export interface CreateOrderInput {
  productId: string;
  quantity: number;
  notes?: string;
}

export interface UpdateOrderInput {
  quantity?: number;
  notes?: string;
  status?: OrderStatus;
}

export interface DeleteResult {
  message: string;
  id: string;
}

export interface HealthStatus {
  status: string;
  service: string;
  version: string;
  environment: string;
}
