import type { Category, CategoryId } from '../types';

export const CATEGORIES: Category[] = [
  {
    id: 'help',
    label: 'Помощь',
    description: 'Выручил с задачей, подхватил срочное, разобрался вместе',
    color: '#f5c56b',
  },
  {
    id: 'support',
    label: 'Поддержка',
    description: 'Был рядом, выслушал, не дал опустить руки',
    color: '#f08a9b',
  },
  {
    id: 'idea',
    label: 'Идея',
    description: 'Подсказал решение, предложил новый взгляд',
    color: '#8fd3ff',
  },
  {
    id: 'mentorship',
    label: 'Наставничество',
    description: 'Научил, объяснил, помог вырасти',
    color: '#b9a7ff',
  },
  {
    id: 'mood',
    label: 'Настроение',
    description: 'Поднял настроение, рассмешил, сделал день теплее',
    color: '#ff9e7a',
  },
  {
    id: 'other',
    label: 'Другое',
    description: 'Всё, за что хочется сказать спасибо',
    color: '#9be3c0',
  },
];

export const CATEGORY_MAP: Record<CategoryId, Category> = Object.fromEntries(
  CATEGORIES.map((category) => [category.id, category]),
) as Record<CategoryId, Category>;

export const CATEGORY_IDS = CATEGORIES.map((category) => category.id);

export function isCategoryId(value: unknown): value is CategoryId {
  return (
    typeof value === 'string' &&
    (CATEGORY_IDS as string[]).includes(value)
  );
}

export function categoryColor(category: CategoryId): string {
  return CATEGORY_MAP[category]?.color ?? CATEGORY_MAP.other.color;
}
