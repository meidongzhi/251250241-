import { useState, useEffect, useCallback } from 'react';
import type { Product, Pagination } from '../types';
import { productsApi } from '../services/api';

export function useProducts(params?: Record<string, string | number>) {
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await productsApi.list(params);
      setProducts(res.data.data);
      setPagination(res.data.pagination);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(params)]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { products, pagination, loading, error, refetch: fetch };
}

export function useProduct(id: string | undefined) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    productsApi
      .getById(id)
      .then((res) => setProduct(res.data.product))
      .catch((err) =>
        setError(err.response?.data?.error?.message || '加载失败')
      )
      .finally(() => setLoading(false));
  }, [id]);

  return { product, loading, error };
}
