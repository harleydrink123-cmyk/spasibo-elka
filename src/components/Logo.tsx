import { TreePine } from 'lucide-react';
import { APP_NAME } from '../config';
import { cn } from '../lib/format';

interface LogoProps {
  compact?: boolean;
  className?: string;
}

export function Logo({ compact = false, className }: LogoProps) {
  return (
    <span className={cn('brand', className)}>
      <span className="brand__mark" aria-hidden="true">
        <TreePine size={23} strokeWidth={1.7} />
      </span>
      <span className="brand__copy">
        <span className="brand__title">{APP_NAME}</span>
        {!compact && <span className="brand__subtitle">Новогодняя игра</span>}
      </span>
    </span>
  );
}
