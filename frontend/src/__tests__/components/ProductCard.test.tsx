import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProductCard from '../../components/ProductCard';
import type { Product } from '../../types';

const mockProduct: Product = {
  id: '1',
  title: '测试商品',
  description: '这是一个测试商品',
  price: 99.9,
  originalPrice: 199.9,
  category: '电子产品',
  condition: 'GOOD',
  images: '[]',
  status: 'ACTIVE',
  sellerId: 's1',
  seller: { id: 's1', username: '测试卖家', avatar: null },
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
};

function renderWithRouter(ui: React.ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('ProductCard', () => {
  it('should render product title', () => {
    renderWithRouter(<ProductCard product={mockProduct} />);
    expect(screen.getByText('测试商品')).toBeInTheDocument();
  });

  it('should render product price', () => {
    renderWithRouter(<ProductCard product={mockProduct} />);
    expect(screen.getByText('¥99.9')).toBeInTheDocument();
  });

  it('should render original price with strikethrough', () => {
    renderWithRouter(<ProductCard product={mockProduct} />);
    expect(screen.getByText('¥199.9')).toBeInTheDocument();
  });

  it('should render seller name', () => {
    renderWithRouter(<ProductCard product={mockProduct} />);
    expect(screen.getByText('测试卖家')).toBeInTheDocument();
  });

  it('should link to product detail page', () => {
    renderWithRouter(<ProductCard product={mockProduct} />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/products/1');
  });

  it('should render category emoji for known categories', () => {
    renderWithRouter(<ProductCard product={{ ...mockProduct, images: '[]', category: '书籍' }} />);
    expect(screen.getByText('📚')).toBeInTheDocument();
  });

  it('should render generic emoji when no images', () => {
    renderWithRouter(<ProductCard product={mockProduct} />);
    expect(screen.getByText('💻')).toBeInTheDocument();
  });
});
