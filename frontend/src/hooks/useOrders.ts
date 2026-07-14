import { useState, useEffect, useCallback } from 'react';
import type { Order } from '../types';
import { ordersApi } from '../services/api';

export function useOrders(params?: { role?: string; status?: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await ordersApi.list(params);
      setOrders(res.data.orders);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(params)]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { orders, loading, error, refetch: fetch };
}
