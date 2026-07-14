import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-2xl">🏫</span>
            <span className="text-xl font-bold text-primary-700">
              Campus Trade
            </span>
          </Link>

          {/* Nav Links */}
          <div className="flex items-center space-x-6">
            <Link
              to="/"
              className="text-gray-600 hover:text-primary-600 font-medium"
            >
              首页
            </Link>

            {user ? (
              <>
                <Link
                  to="/publish"
                  className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 font-medium"
                >
                  发布商品
                </Link>
                <Link
                  to="/orders"
                  className="text-gray-600 hover:text-primary-600 font-medium"
                >
                  我的订单
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="text-orange-600 hover:text-orange-700 font-medium"
                  >
                    后台管理
                  </Link>
                )}
                <Link
                  to={`/profile/${user.id}`}
                  className="text-gray-600 hover:text-primary-600 font-medium"
                >
                  {user.username}
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-gray-400 hover:text-red-500 font-medium"
                >
                  退出
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-gray-600 hover:text-primary-600 font-medium"
                >
                  登录
                </Link>
                <Link
                  to="/register"
                  className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 font-medium"
                >
                  注册
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
