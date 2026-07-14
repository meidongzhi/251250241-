import { useState, useEffect } from 'react';
import { adminApi } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';

interface AdminUser {
  id: string;
  username: string;
  email: string;
  role: string;
  createdAt: string;
  _count: { products: number; ordersAsBuyer: number; ordersAsSeller: number };
}

export default function UsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchUsers = async (s?: string) => {
    try {
      const res = await adminApi.listUsers(s || undefined);
      setUsers(res.data.users);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleRole = async (userId: string, currentRole: string) => {
    const newRole = currentRole === 'ADMIN' ? 'USER' : 'ADMIN';
    if (!window.confirm(`确定将角色改为 ${newRole} 吗？`)) return;
    try {
      await adminApi.updateUserRole(userId, newRole);
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
    } catch (err: any) {
      alert(err.response?.data?.error?.message || '操作失败');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">用户管理</h1>

      <div className="mb-4 flex gap-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="搜索用户名或邮箱..."
          className="px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500"
        />
        <button
          onClick={() => fetchUsers(search)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          搜索
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-gray-500">
              <th className="p-3">用户名</th>
              <th className="p-3">邮箱</th>
              <th className="p-3">角色</th>
              <th className="p-3">商品</th>
              <th className="p-3">购买</th>
              <th className="p-3">售出</th>
              <th className="p-3">注册时间</th>
              <th className="p-3">操作</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="p-3 font-medium">{user.username}</td>
                <td className="p-3 text-gray-500">{user.email}</td>
                <td className="p-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      user.role === 'ADMIN'
                        ? 'bg-orange-100 text-orange-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {user.role}
                  </span>
                </td>
                <td className="p-3">{user._count.products}</td>
                <td className="p-3">{user._count.ordersAsBuyer}</td>
                <td className="p-3">{user._count.ordersAsSeller}</td>
                <td className="p-3 text-gray-400">
                  {new Date(user.createdAt).toLocaleDateString('zh-CN')}
                </td>
                <td className="p-3">
                  <button
                    onClick={() => handleToggleRole(user.id, user.role)}
                    className="text-primary-600 hover:text-primary-700 font-medium text-xs"
                  >
                    {user.role === 'ADMIN' ? '降为用户' : '升为管理员'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
