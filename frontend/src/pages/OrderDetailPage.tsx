import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ordersApi, reviewsApi } from '../services/api';
import OrderStatusBadge from '../components/OrderStatusBadge';
import StarRating from '../components/StarRating';
import LoadingSpinner from '../components/LoadingSpinner';
import type { Order } from '../types';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState('');

  // Review state
  const [showReview, setShowReview] = useState(false);
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!id) return;
    try {
      const res = await ordersApi.getById(id);
      setOrder(res.data.order);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || '加载失败');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleStatusUpdate = async (newStatus: string) => {
    if (!id) return;
    setActionLoading(newStatus);
    try {
      await ordersApi.updateStatus(id, newStatus as any);
      await fetchOrder();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || '操作失败');
    } finally {
      setActionLoading('');
    }
  };

  const handleSubmitReview = async () => {
    if (!id || !content.trim()) return;
    setReviewSubmitting(true);
    try {
      await reviewsApi.create({ orderId: id, rating, content: content.trim() });
      setShowReview(false);
      await fetchOrder();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || '评价失败');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <div className="text-center py-16 text-red-500">{error}</div>;
  if (!order) return <div className="text-center py-16 text-gray-500">订单不存在</div>;

  const isBuyer = user?.id === order.buyerId;
  const isSeller = user?.id === order.sellerId;
  const canReview =
    isBuyer &&
    (order.status === 'RECEIVED' || order.status === 'COMPLETED') &&
    !order.review;

  return (
    <div className="max-w-3xl mx-auto">
      <Link to="/orders" className="text-primary-600 text-sm mb-4 inline-block">
        ← 返回订单列表
      </Link>

      <div className="bg-white rounded-xl shadow-sm border p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold">订单详情</h1>
          <OrderStatusBadge status={order.status} />
        </div>

        {/* Product Info */}
        <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg mb-6">
          <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center text-2xl">
            📦
          </div>
          <div className="flex-1">
            <Link
              to={`/products/${order.productId}`}
              className="font-semibold text-primary-600 hover:text-primary-700"
            >
              {order.product.title}
            </Link>
            <p className="text-lg font-bold text-red-500 mt-1">¥{order.amount}</p>
          </div>
        </div>

        {/* Order Info */}
        <div className="space-y-3 text-sm">
          <div className="flex justify-between border-b pb-2">
            <span className="text-gray-500">买家</span>
            <span>{order.buyer.username}</span>
          </div>
          <div className="flex justify-between border-b pb-2">
            <span className="text-gray-500">卖家</span>
            <span>{order.seller.username}</span>
          </div>
          <div className="flex justify-between border-b pb-2">
            <span className="text-gray-500">下单时间</span>
            <span>{new Date(order.createdAt).toLocaleString('zh-CN')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">最后更新</span>
            <span>{new Date(order.updatedAt).toLocaleString('zh-CN')}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 space-y-3">
          {/* Buyer actions */}
          {isBuyer && order.status === 'RECEIVED' && !order.review && (
            <button
              onClick={() => setShowReview(true)}
              className="w-full py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 font-medium"
            >
              去评价
            </button>
          )}
          {isBuyer && order.status === 'SHIPPED' && (
            <button
              onClick={() => handleStatusUpdate('RECEIVED')}
              disabled={actionLoading === 'RECEIVED'}
              className="w-full py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 font-medium disabled:opacity-50"
            >
              {actionLoading === 'RECEIVED' ? '处理中...' : '确认收货'}
            </button>
          )}

          {/* Seller actions */}
          {isSeller && order.status === 'PENDING' && (
            <button
              onClick={() => handleStatusUpdate('CONFIRMED')}
              disabled={actionLoading === 'CONFIRMED'}
              className="w-full py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-medium disabled:opacity-50"
            >
              {actionLoading === 'CONFIRMED' ? '处理中...' : '确认订单'}
            </button>
          )}
          {isSeller && order.status === 'CONFIRMED' && (
            <button
              onClick={() => handleStatusUpdate('SHIPPED')}
              disabled={actionLoading === 'SHIPPED'}
              className="w-full py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 font-medium disabled:opacity-50"
            >
              {actionLoading === 'SHIPPED' ? '处理中...' : '标记发货'}
            </button>
          )}

          {/* Cancel (both parties, only before COMPLETED) */}
          {!['COMPLETED', 'CANCELLED'].includes(order.status) && (
            <button
              onClick={() => {
                if (window.confirm('确定要取消订单吗？')) handleStatusUpdate('CANCELLED');
              }}
              disabled={actionLoading === 'CANCELLED'}
              className="w-full py-2 border border-red-300 text-red-500 rounded-lg hover:bg-red-50 font-medium disabled:opacity-50"
            >
              {actionLoading === 'CANCELLED' ? '处理中...' : '取消订单'}
            </button>
          )}
        </div>

        {/* Review Form */}
        {showReview && (
          <div className="mt-6 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
            <h3 className="font-semibold mb-3">评价卖家</h3>
            <div className="mb-3">
              <label className="block text-sm text-gray-600 mb-1">评分</label>
              <StarRating rating={rating} interactive onChange={setRating} size="lg" />
            </div>
            <div className="mb-3">
              <label className="block text-sm text-gray-600 mb-1">评价内容</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border rounded-lg resize-none outline-none focus:ring-2 focus:ring-primary-500"
                placeholder="分享你的交易体验..."
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSubmitReview}
                disabled={reviewSubmitting || !content.trim()}
                className="px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 font-medium disabled:opacity-50"
              >
                {reviewSubmitting ? '提交中...' : '提交评价'}
              </button>
              <button
                onClick={() => setShowReview(false)}
                className="px-4 py-2 border rounded-lg hover:bg-gray-100"
              >
                取消
              </button>
            </div>
          </div>
        )}

        {/* Existing Review */}
        {order.review && (
          <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
            <h3 className="font-semibold mb-2 text-green-800">你的评价</h3>
            <StarRating rating={order.review.rating} size="sm" />
            <p className="text-gray-600 mt-2">{order.review.content}</p>
          </div>
        )}
      </div>
    </div>
  );
}
