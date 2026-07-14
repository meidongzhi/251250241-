import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { reviewsApi } from '../services/api';
import StarRating from '../components/StarRating';
import LoadingSpinner from '../components/LoadingSpinner';
import type { Review } from '../types';

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    reviewsApi
      .getByUser(id)
      .then((res) => {
        setReviews(res.data.reviews);
        setAvgRating(res.data.avgRating);
        setTotalCount(res.data.totalCount);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center text-2xl">
            👤
          </div>
          <div>
            <h1 className="text-xl font-bold">
              {reviews[0]?.target?.username || '用户'}
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <StarRating rating={Math.round(avgRating)} size="sm" />
              <span className="text-sm text-gray-500">
                {avgRating > 0 ? avgRating.toFixed(1) : '暂无评分'} ({totalCount} 条评价)
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <h2 className="text-lg font-semibold mb-4">收到的评价</h2>
        {reviews.length === 0 ? (
          <p className="text-gray-500 text-center py-8">暂无评价</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="bg-white rounded-xl shadow-sm border p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/profile/${review.reviewerId}`}
                      className="font-medium text-primary-600"
                    >
                      {review.reviewer.username}
                    </Link>
                    <StarRating rating={review.rating} size="sm" />
                  </div>
                  <Link
                    to={`/products/${review.productId}`}
                    className="text-sm text-gray-400 hover:text-primary-600"
                  >
                    查看商品 →
                  </Link>
                </div>
                <p className="text-gray-600 mt-2">{review.content}</p>
                <p className="text-xs text-gray-400 mt-2">
                  {new Date(review.createdAt).toLocaleDateString('zh-CN')}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
