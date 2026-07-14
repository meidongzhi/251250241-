import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useProduct } from '../hooks/useProducts';
import { useAuth } from '../hooks/useAuth';
import { ordersApi, reviewsApi } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import StarRating from '../components/StarRating';
import type { Review } from '../types';
import { CONDITION_LABELS } from '../types';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { product, loading, error } = useProduct(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [buying, setBuying] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);

  useEffect(() => {
    if (id) {
      reviewsApi.getByProduct(id).then((res) => {
        setReviews(res.data.reviews);
        setAvgRating(res.data.avgRating);
        setReviewCount(res.data.totalCount);
      }).catch(() => {});
    }
  }, [id]);

  const handleBuy = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!id) return;

    setBuying(true);
    setOrderError('');
    try {
      await ordersApi.create(id);
      navigate('/orders');
    } catch (err: any) {
      setOrderError(err.response?.data?.error?.message || '下单失败');
    } finally {
      setBuying(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <div className="text-center py-16 text-red-500">{error}</div>;
  if (!product) return <div className="text-center py-16 text-gray-500">商品不存在</div>;

  const isOwner = user?.id === product.sellerId;
  let images: string[] = [];
  try { images = JSON.parse(product.images || '[]'); } catch { /* keep empty */ }
  const canBuy = user && !isOwner && product.status === 'ACTIVE';

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back */}
      <Link to="/" className="text-primary-600 hover:text-primary-700 text-sm mb-4 inline-block">
        ← 返回首页
      </Link>

      <div className="bg-white rounded-xl shadow-sm border p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Image */}
          <div className="aspect-square bg-gradient-to-br from-primary-50 to-primary-100 rounded-xl flex items-center justify-center">
            {images.length > 0 ? (
              <img src={images[0]} alt={product.title} className="w-full h-full object-cover rounded-xl" />
            ) : (
              <span className="text-8xl">📦</span>
            )}
          </div>

          {/* Info */}
          <div>
            <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">
              {product.category}
            </span>
            <h1 className="text-2xl font-bold mt-2">{product.title}</h1>

            <div className="flex items-center mt-3">
              <span className="text-3xl font-bold text-red-500">¥{product.price}</span>
              {product.originalPrice && (
                <span className="text-gray-400 line-through ml-3">
                  ¥{product.originalPrice}
                </span>
              )}
            </div>

            <div className="mt-4 space-y-2 text-sm text-gray-600">
              <div className="flex justify-between border-b pb-2">
                <span>成色</span>
                <span className="font-medium">{CONDITION_LABELS[product.condition] || product.condition}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span>卖家</span>
                <Link to={`/profile/${product.sellerId}`} className="font-medium text-primary-600">
                  {product.seller.username}
                </Link>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span>发布时间</span>
                <span>{new Date(product.createdAt).toLocaleDateString('zh-CN')}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span>状态</span>
                <span className={product.status === 'ACTIVE' ? 'text-green-600' : 'text-gray-400'}>
                  {product.status === 'ACTIVE' ? '在售' : product.status === 'SOLD' ? '已售' : '已下架'}
                </span>
              </div>
            </div>

            {orderError && (
              <div className="mt-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm">{orderError}</div>
            )}

            <div className="mt-6">
              {canBuy && (
                <button
                  onClick={handleBuy}
                  disabled={buying}
                  className="w-full py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 font-bold text-lg disabled:opacity-50"
                >
                  {buying ? '下单中...' : '立即购买'}
                </button>
              )}
              {user && isOwner && (
                <p className="text-center text-gray-500 py-3">这是你发布的商品</p>
              )}
              {!user && (
                <button
                  onClick={() => navigate('/login')}
                  className="w-full py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 font-bold text-lg"
                >
                  登录后购买
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="mt-8">
          <h2 className="text-lg font-semibold mb-3">商品描述</h2>
          <p className="text-gray-600 whitespace-pre-wrap">{product.description}</p>
        </div>
      </div>

      {/* Reviews */}
      <div className="mt-8 bg-white rounded-xl shadow-sm border p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">商品评价 ({reviewCount})</h2>
          {avgRating > 0 && (
            <div className="flex items-center gap-2">
              <StarRating rating={Math.round(avgRating)} />
              <span className="text-gray-500">{avgRating.toFixed(1)}</span>
            </div>
          )}
        </div>

        {reviews.length === 0 ? (
          <p className="text-gray-500 text-center py-8">暂无评价</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="border-b pb-4">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{review.reviewer.username}</span>
                  <StarRating rating={review.rating} size="sm" />
                  <span className="text-xs text-gray-400">
                    {new Date(review.createdAt).toLocaleDateString('zh-CN')}
                  </span>
                </div>
                <p className="text-gray-600 mt-1">{review.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
