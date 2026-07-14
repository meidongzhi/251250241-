import axios from 'axios';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000/api';
const REQUEST_TIMEOUT = 10000;

const api = axios.create({
  baseURL: BACKEND_URL,
  timeout: REQUEST_TIMEOUT,
});

export interface ProductResult {
  id: string;
  title: string;
  price: number;
  condition: string;
  category: string;
  seller: string;
  createdAt: string;
}

export interface PriceSuggestion {
  min: number;
  max: number;
  avg: number;
  count: number;
}

/**
 * Search products by keyword
 */
export async function searchProducts(
  query: string,
  limit = 5
): Promise<ProductResult[]> {
  try {
    const res = await api.get('/products', {
      params: { search: query, size: limit },
    });
    return res.data.data.map((p: any) => ({
      id: p.id,
      title: p.title,
      price: p.price,
      condition: p.condition,
      category: p.category,
      seller: p.seller?.username ?? '未知卖家',
      createdAt: p.createdAt,
    }));
  } catch (error) {
    console.error('searchProducts error:', (error as Error).message);
    return [];
  }
}

/**
 * Get product recommendations
 */
export async function getRecommendations(): Promise<ProductResult[]> {
  try {
    const res = await api.get('/products', {
      params: { size: 10, sort: 'newest' },
    });
    return res.data.data.map((p: any) => ({
      id: p.id,
      title: p.title,
      price: p.price,
      condition: p.condition,
      category: p.category,
      seller: p.seller?.username ?? '未知卖家',
      createdAt: p.createdAt,
    }));
  } catch (error) {
    console.error('getRecommendations error:', (error as Error).message);
    return [];
  }
}

/**
 * Get price suggestions for a category
 */
export async function getPriceSuggestions(
  category: string
): Promise<PriceSuggestion | null> {
  try {
    const res = await api.get('/products', {
      params: { category, size: 50 },
    });
    const products = res.data.data as any[];
    if (products.length === 0) return null;

    const prices = products.map((p) => p.price);
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
      avg: Math.round((prices.reduce((a, b) => a + b, 0) / prices.length) * 100) / 100,
      count: prices.length,
    };
  } catch (error) {
    console.error('getPriceSuggestions error:', (error as Error).message);
    return null;
  }
}

/**
 * Get product detail
 */
export async function getProductDetail(
  id: string
): Promise<ProductResult | null> {
  try {
    const res = await api.get(`/products/${id}`);
    const p = res.data.product;
    return {
      id: p.id,
      title: p.title,
      price: p.price,
      condition: p.condition,
      category: p.category,
      seller: p.seller?.username ?? '未知卖家',
      createdAt: p.createdAt,
    };
  } catch (error) {
    console.error('getProductDetail error:', (error as Error).message);
    return null;
  }
}

// Tool definitions for OpenAI function calling
export const TOOL_DEFINITIONS = [
  {
    type: 'function' as const,
    function: {
      name: 'search_products',
      description: '搜索校园二手商品，支持关键词搜索',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: '搜索关键词，如"笔记本电脑"、"教材"等',
          },
          limit: {
            type: 'number',
            description: '返回结果数量，默认5',
          },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'get_recommendations',
      description: '获取最新的商品推荐',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'get_price_suggestions',
      description: '获取某个分类商品的价格参考（最低、最高、平均价）',
      parameters: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            description: '商品分类，如"电子产品"、"书籍"、"生活用品"等',
          },
        },
        required: ['category'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'get_product_detail',
      description: '获取商品详细信息',
      parameters: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: '商品ID',
          },
        },
        required: ['id'],
      },
    },
  },
];
