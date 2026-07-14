import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import OrderStatusBadge from '../../components/OrderStatusBadge';

describe('OrderStatusBadge', () => {
  it('should render correct label for PENDING', () => {
    render(<OrderStatusBadge status="PENDING" />);
    expect(screen.getByText('待确认')).toBeInTheDocument();
  });

  it('should render correct label for COMPLETED', () => {
    render(<OrderStatusBadge status="COMPLETED" />);
    expect(screen.getByText('已完成')).toBeInTheDocument();
  });

  it('should apply yellow color for PENDING', () => {
    render(<OrderStatusBadge status="PENDING" />);
    const badge = screen.getByText('待确认');
    expect(badge.className).toContain('yellow');
  });

  it('should apply green color for RECEIVED', () => {
    render(<OrderStatusBadge status="RECEIVED" />);
    const badge = screen.getByText('已收货');
    expect(badge.className).toContain('green');
  });

  it('should apply red color for CANCELLED', () => {
    render(<OrderStatusBadge status="CANCELLED" />);
    const badge = screen.getByText('已取消');
    expect(badge.className).toContain('red');
  });
});
