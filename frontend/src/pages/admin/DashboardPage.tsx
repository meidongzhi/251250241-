import { useState, useEffect } from 'react';
import { adminApi } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';

interface DashboardStats {
  totalUsers: number;
  totalProducts: number;
  totalOrders: number;
  statusCounts: Array<{ status: string; count: number }>;
  recentOrders: Array<{
    id: string;
    status: string;
    amount: number;
    buyer: { username: string };
    seller: { username: string };
    product: { title: string };
    createdAt: string;
  }>;
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: '待确认',
  CONFIRMED: '已确认',
  SHIPPED: '已发货',
  RECEIVED: '已收货',
  COMPLETED: '已完成',
  CANCELLED: '已取消',
};

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .dashboard()
      .then((res) => setStats(res.data.stats))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!stats) return <div className="text-center py-8 text-red-500">加载失败</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">管理后台</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <p className="text-gray-500 text-sm">总用户数</p>
          <p className="text-3xl font-bold mt-1">{stats.totalUsers}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <p className="text-gray-500 text-sm">总商品数</p>
          <p className="text-3xl font-bold mt-1">{stats.totalProducts}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <p className="text-gray-500 text-sm">总订单数</p>
          <p className="text-3xl font-bold mt-1">{stats.totalOrders}</p>
        </div>
      </div>

      {/* Order Status Distribution */}
      <div className="bg-white rounded-xl shadow-sm border p-6 mb-8">
        <h2 className="font-semibold mb-4">订单状态分布</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {stats.statusCounts.map((s) => (
            <div key={s.status} className="text-center p-3 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold">{s.count}</p>
              <p className="text-xs text-gray-500">{STATUS_LABELS[s.status] || s.status}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h2 className="font-semibold mb-4">最近订单</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-gray-500">
                <th className="pb-2">商品</th>
                <th className="pb-2">买家</th>
                <th className="pb-2">卖家</th>
                <th className="pb-2">金额</th>
                <th className="pb-2">状态</th>
                <th className="pb-2">时间</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentOrders.map((order) => (
                <tr key={order.id} className="border-b last:border-0">
                  <td className="py-2">{order.product.title}</td>
                  <td className="py-2">{order.buyer.username}</td>
                  <td className="py-2">{order.seller.username}</td>
                  <td className="py-2">¥{order.amount}</td>
                  <td className="py-2">{STATUS_LABELS[order.status] || order.status}</td>
                  <td className="py-2 text-gray-400">
                    {new Date(order.createdAt).toLocaleDateString('zh-CN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
