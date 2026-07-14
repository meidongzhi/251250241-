import axios from 'axios';
import type {
  User,
  Product,
  Order,
  Review,
  PaginatedResponse,
  OrderStatus,
} from '../types';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

// Attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

// ========== Auth ==========
export const authApi = {
  register: (data: { username: string; email: string; password: string }) =>
    api.post<{ user: User; token: string }>('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    api.post<{ user: User; token: string }>('/auth/login', data),

  me: () => api.get<{ user: User }>('/auth/me'),
};

// ========== Products ==========
export const productsApi = {
  list: (params?: Record<string, string | number>) =>
    api.get<PaginatedResponse<Product>>('/products', { params }),

  getById: (id: string) => api.get<{ product: Product }>(`/products/${id}`),

  create: (data: {
    title: string;
    description: string;
    price: number;
    originalPrice?: number;
    category: string;
    condition: string;
    images?: string[];
  }) => api.post<{ product: Product }>('/products', data),

  update: (id: string, data: Record<string, unknown>) =>
    api.put<{ product: Product }>(`/products/${id}`, data),

  delete: (id: string) => api.delete(`/products/${id}`),
};

// ========== Orders ==========
export const ordersApi = {
  create: (productId: string) =>
    api.post<{ order: Order }>('/orders', { productId }),

  list: (params?: { role?: string; status?: string }) =>
    api.get<{ orders: Order[] }>('/orders', { params }),

  getById: (id: string) => api.get<{ order: Order }>(`/orders/${id}`),

  updateStatus: (id: string, status: OrderStatus) =>
    api.put<{ order: Order }>(`/orders/${id}/status`, { status }),
};

// ========== Reviews ==========
export const reviewsApi = {
  create: (data: { orderId: string; rating: number; content: string }) =>
    api.post<{ review: Review }>('/reviews', data),

  getByProduct: (productId: string) =>
    api.get<{ reviews: Review[]; avgRating: number; totalCount: number }>(
      `/reviews/product/${productId}`
    ),

  getByUser: (userId: string) =>
    api.get<{ reviews: Review[]; avgRating: number; totalCount: number }>(
      `/reviews/user/${userId}`
    ),
};

// ========== Agent ==========
export const agentApi = {
  chat: (message: string) =>
    api.post<{ reply: string; products?: Array<{ id: string; title: string; price: number; condition: string; seller: string }> }>(
      '/agent/chat',
      { message }
    ),

  recommendations: () =>
    api.get<{ products: Product[] }>('/agent/recommendations'),
};

// ========== Admin ==========
export const adminApi = {
  dashboard: () => api.get('/admin/dashboard'),
  listUsers: (search?: string) =>
    api.get<{ users: Array<User & { _count: { products: number; ordersAsBuyer: number; ordersAsSeller: number } }> }>('/admin/users', { params: { search } }),
  updateUserRole: (userId: string, role: string) =>
    api.put(`/admin/users/${userId}`, { role }),
  listProducts: (status?: string) =>
    api.get<{ products: Product[] }>('/admin/products', { params: { status } }),
  updateProductStatus: (productId: string, status: string) =>
    api.put(`/admin/products/${productId}/status`, { status }),
};

export default api;
