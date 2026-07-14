import { Link } from 'react-router-dom';
import type { Product } from '../types';
import StarRating from './StarRating';

interface ProductCardProps {
  product: Product;
}

function safeParseImages(images: string): string[] {
  try {
    return JSON.parse(images || '[]');
  } catch {
    return [];
  }
}

export default function ProductCard({ product }: ProductCardProps) {
  const images: string[] = safeParseImages(product.images);

  return (
    <Link
      to={`/products/${product.id}`}
      className="block bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md hover:border-primary-200 transition-all overflow-hidden"
    >
      {/* Image */}
      <div className="aspect-[4/3] bg-gradient-to-br from-primary-100 to-primary-50 flex items-center justify-center">
        {images.length > 0 ? (
          <img
            src={images[0]}
            alt={product.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-5xl">
            {getCategoryEmoji(product.category)}
          </span>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 truncate">{product.title}</h3>
        <p className="text-sm text-gray-500 mt-1 truncate">
          {product.description}
        </p>

        <div className="flex items-center justify-between mt-3">
          <div>
            <span className="text-lg font-bold text-red-500">
              ¥{product.price}
            </span>
            {product.originalPrice && (
              <span className="text-sm text-gray-400 line-through ml-2">
                ¥{product.originalPrice}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between mt-2 text-sm text-gray-500">
          <span>{product.seller.username}</span>
          <div className="flex items-center space-x-1">
            {product.avgRating !== undefined && product.avgRating > 0 && (
              <>
                <StarRating rating={Math.round(product.avgRating)} size="sm" />
                <span>({product.reviewCount || 0})</span>
              </>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

function getCategoryEmoji(category: string): string {
  const map: Record<string, string> = {
    电子产品: '💻',
    书籍: '📚',
    生活用品: '🏠',
    衣物: '👔',
    运动器材: '⚽',
    乐器: '🎸',
    家具: '🪑',
  };
  return map[category] || '📦';
}
