// ========== User ==========
export interface User {
  id: string;
  username: string;
  email: string;
  avatar: string | null;
  role: 'USER' | 'ADMIN';
  createdAt: string;
}

// ========== Product ==========
export type ProductCondition = 'LIKE_NEW' | 'GOOD' | 'FAIR' | 'WORN';
export type ProductStatus = 'ACTIVE' | 'SOLD' | 'HIDDEN';

export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice: number | null;
  category: string;
  condition: ProductCondition;
  images: string;
  status: ProductStatus;
  sellerId: string;
  seller: Pick<User, 'id' | 'username' | 'avatar'>;
  createdAt: string;
  updatedAt: string;
  reviewCount?: number;
  avgRating?: number;
}

// ========== Order ==========
export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'SHIPPED'
  | 'RECEIVED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface Order {
  id: string;
  buyerId: string;
  sellerId: string;
  productId: string;
  status: OrderStatus;
  amount: number;
  buyer: Pick<User, 'id' | 'username' | 'avatar'>;
  seller: Pick<User, 'id' | 'username' | 'avatar'>;
  product: Product;
  review?: Review | null;
  createdAt: string;
  updatedAt: string;
}

// ========== Review ==========
export interface Review {
  id: string;
  orderId: string;
  reviewerId: string;
  targetId: string;
  productId: string;
  rating: number;
  content: string;
  reviewer: Pick<User, 'id' | 'username' | 'avatar'>;
  target?: Pick<User, 'id' | 'username' | 'avatar'>;
  product?: Pick<Product, 'id' | 'title'>;
  createdAt: string;
}

// ========== Pagination ==========
export interface Pagination {
  page: number;
  size: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: Pagination;
}

// ========== API Response ==========
export interface ApiResponse<T> {
  [key: string]: T;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}

// ========== Status Labels ==========
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: '待确认',
  CONFIRMED: '已确认',
  SHIPPED: '已发货',
  RECEIVED: '已收货',
  COMPLETED: '已完成',
  CANCELLED: '已取消',
};

export const CONDITION_LABELS: Record<ProductCondition, string> = {
  LIKE_NEW: '几乎全新',
  GOOD: '良好',
  FAIR: '一般',
  WORN: '有磨损',
};

export const CATEGORIES = [
  '电子产品',
  '书籍',
  '生活用品',
  '衣物',
  '运动器材',
  '乐器',
  '家具',
  '其他',
];
