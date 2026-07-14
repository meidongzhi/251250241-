import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import ErrorBoundary from './ErrorBoundary';

export default function Layout() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
      <footer className="bg-white border-t mt-12 py-6 text-center text-gray-500 text-sm">
        🏫 Campus Trade 校园二手交易平台 &copy; {new Date().getFullYear()}
      </footer>
    </div>
  );
}
