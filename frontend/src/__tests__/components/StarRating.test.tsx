import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import StarRating from '../../components/StarRating';

describe('StarRating', () => {
  it('should render 5 stars', () => {
    render(<StarRating rating={3} />);
    const stars = screen.getAllByText('★');
    expect(stars).toHaveLength(5);
  });

  it('should render correct filled stars', () => {
    render(<StarRating rating={4} />);
    const stars = screen.getAllByText('★');
    // First 4 stars should be yellow, 5th gray
    expect(stars[0].className).toContain('yellow-400');
    expect(stars[3].className).toContain('yellow-400');
    expect(stars[4].className).toContain('gray-300');
  });

  it('should call onChange when interactive', () => {
    const onChange = vi.fn();
    render(<StarRating rating={1} interactive onChange={onChange} />);
    const stars = screen.getAllByText('★');
    fireEvent.click(stars[4]); // Click 5th star
    expect(onChange).toHaveBeenCalledWith(5);
  });

  it('should not call onChange when not interactive', () => {
    const onChange = vi.fn();
    render(<StarRating rating={1} onChange={onChange} />);
    const stars = screen.getAllByText('★');
    fireEvent.click(stars[2]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('should apply size classes', () => {
    const { container } = render(<StarRating rating={3} size="lg" />);
    const div = container.firstChild as HTMLElement;
    expect(div.className).toContain('text-2xl');
  });
});
