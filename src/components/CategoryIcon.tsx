import {
  GraduationCap,
  HandHeart,
  HeartHandshake,
  Lightbulb,
  PartyPopper,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type { CategoryId } from '../types';

const ICONS: Record<CategoryId, LucideIcon> = {
  help: HandHeart,
  support: HeartHandshake,
  idea: Lightbulb,
  mentorship: GraduationCap,
  mood: PartyPopper,
  other: Sparkles,
};

interface CategoryIconProps {
  category: CategoryId;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export function CategoryIcon({
  category,
  size = 14,
  strokeWidth = 2,
  className,
}: CategoryIconProps) {
  const Icon = ICONS[category] ?? Sparkles;
  return <Icon size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
}
