import { useState, useEffect } from 'react';
import { adminApi } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import type { Product } from '../../types';

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchProducts = async (status?: string) => {
    setLoading(true);
    try {
      const res = await adminApi.listProducts(status || undefined);
      setProducts(res.data.products);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleStatusChange = async (productId: string, newStatus: string) => {
    try {
      await adminApi.updateProductStatus(productId, newStatus);
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, status: newStatus as any } : p))
      );
    } catch (err: any) {
      alert(err.response?.data?.error?.message || '操作失败');
    }
  };

  if (loading) return <LoadingSpinner />;

  const statuses = ['', 'ACTIVE', 'SOLD', 'HIDDEN'];
  const statusLabels: Record<string, string> = {
    '': '全部',
    ACTIVE: '在售',
    SOLD: '已售',
    HIDDEN: '已下架',
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">商品管理</h1>

      <div className="flex gap-2 mb-4">
        {statuses.map((s) => (
          <button
            key={s}
            onClick={() => {
              setStatusFilter(s);
              fetchProducts(s || undefined);
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              statusFilter === s
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {statusLabels[s]}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-gray-500">
              <th className="p-3">商品</th>
              <th className="p-3">卖家</th>
              <th className="p-3">价格</th>
              <th className="p-3">分类</th>
              <th className="p-3">状态</th>
              <th className="p-3">时间</th>
              <th className="p-3">操作</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="p-3 font-medium max-w-xs truncate">{product.title}</td>
                <td className="p-3">{product.seller.username}</td>
                <td className="p-3">¥{product.price}</td>
                <td className="p-3">{product.category}</td>
                <td className="p-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      product.status === 'ACTIVE'
                        ? 'bg-green-100 text-green-800'
                        : product.status === 'SOLD'
                          ? 'bg-gray-100 text-gray-800'
                          : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {statusLabels[product.status] || product.status}
                  </span>
                </td>
                <td className="p-3 text-gray-400">
                  {new Date(product.createdAt).toLocaleDateString('zh-CN')}
                </td>
                <td className="p-3">
                  <select
                    value={product.status}
                    onChange={(e) => handleStatusChange(product.id, e.target.value)}
                    className="text-xs border rounded px-2 py-1 outline-none"
                  >
                    <option value="ACTIVE">在售</option>
                    <option value="SOLD">已售</option>
                    <option value="HIDDEN">下架</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
