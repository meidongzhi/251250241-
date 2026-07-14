import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useOrders } from '../hooks/useOrders';
import OrderStatusBadge from '../components/OrderStatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';

export default function OrdersPage() {
  const [tab, setTab] = useState<'buyer' | 'seller'>('buyer');
  const { orders, loading, error } = useOrders({ role: tab });

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">我的订单</h1>

      {/* Tabs */}
      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setTab('buyer')}
          className={`px-6 py-2 rounded-lg font-medium transition-colors ${
            tab === 'buyer'
              ? 'bg-primary-600 text-white'
              : 'bg-white text-gray-600 border hover:bg-gray-50'
          }`}
        >
          我购买的
        </button>
        <button
          onClick={() => setTab('seller')}
          className={`px-6 py-2 rounded-lg font-medium transition-colors ${
            tab === 'seller'
              ? 'bg-primary-600 text-white'
              : 'bg-white text-gray-600 border hover:bg-gray-50'
          }`}
        >
          我卖出的
        </button>
      </div>

      {loading && <LoadingSpinner />}
      {error && <div className="text-center py-8 text-red-500">{error}</div>}

      {!loading && !error && orders.length === 0 && (
        <div className="text-center py-16 bg-white rounded-xl border">
          <p className="text-6xl mb-4">📋</p>
          <p className="text-gray-500">暂无订单</p>
        </div>
      )}

      <div className="space-y-4">
        {orders.map((order) => (
          <Link
            key={order.id}
            to={`/orders/${order.id}`}
            className="block bg-white rounded-xl shadow-sm border p-4 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center text-2xl">
                  📦
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{order.product.title}</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {tab === 'buyer'
                      ? `卖家: ${order.seller.username}`
                      : `买家: ${order.buyer.username}`}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-red-500">¥{order.amount}</p>
                <OrderStatusBadge status={order.status} />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
