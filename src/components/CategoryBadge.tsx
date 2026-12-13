import type { CSSProperties } from 'react';
import { CATEGORY_MAP } from '../data/categories';
import { cn } from '../lib/format';
import type { CategoryId } from '../types';
import { CategoryIcon } from './CategoryIcon';

interface CategoryBadgeProps {
  category: CategoryId;
  tone?: 'dark' | 'light';
  className?: string;
}

export function CategoryBadge({
  category,
  tone = 'dark',
  className,
}: CategoryBadgeProps) {
  const meta = CATEGORY_MAP[category] ?? CATEGORY_MAP.other;
  return (
    <span
      className={cn('cat-badge', tone === 'light' && 'cat-badge--light', className)}
      style={{ '--cat': meta.color } as CSSProperties}
    >
      <CategoryIcon category={meta.id} />
      {meta.label}
    </span>
  );
}
