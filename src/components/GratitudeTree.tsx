import { useId, useMemo, type CSSProperties, type KeyboardEvent } from 'react';
import { CATEGORIES, CATEGORY_MAP } from '../data/categories';
import { clamp, cn, hashString, mulberry32 } from '../lib/format';
import type { Thanks } from '../types';

interface Slot {
  x: number;
  y: number;
  size: number;
}

const ROWS: Array<{ y: number; half: number; count: number }> = [
  { y: 168, half: 34, count: 2 },
  { y: 210, half: 52, count: 3 },
  { y: 255, half: 56, count: 3 },
  { y: 300, half: 83, count: 4 },
  { y: 345, half: 110, count: 4 },
  { y: 390, half: 104, count: 5 },
  { y: 435, half: 140, count: 5 },
  { y: 480, half: 177, count: 6 },
  { y: 525, half: 156, count: 6 },
  { y: 570, half: 196, count: 7 },
  { y: 613, half: 234, count: 8 },
];

function buildSlots(): Slot[] {
  const random = mulberry32(20261231);
  const slots: Slot[] = [];
  for (const row of ROWS) {
    for (let index = 0; index < row.count; index += 1) {
      const position = (index + 0.5) / row.count;
      const spread = position * 2 - 1;
      const x = 320 + spread * row.half * (0.62 + random() * 0.22);
      const y = row.y + (random() - 0.5) * 12;
      const size = 6.8 + random() * 4.4;
      slots.push({ x, y, size });
    }
  }
  return slots;
}

const SLOTS = buildSlots();

interface Ornament {
  key: string;
  slot: Slot;
  color: string;
  thanks?: Thanks;
  delay: number;
}

interface GratitudeTreeProps {
  thanks?: Thanks[];
  progress?: number;
  finale?: boolean;
  decorative?: boolean;
  onSelect?: (thanks: Thanks) => void;
  className?: string;
}

export function GratitudeTree({
  thanks = [],
  progress = 0,
  finale = false,
  decorative = false,
  onSelect,
  className,
}: GratitudeTreeProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const interactive = !decorative && Boolean(onSelect);
  const clamped = clamp(finale ? 1 : progress, 0, 1);

  const ornaments = useMemo<Ornament[]>(() => {
    if (decorative) {
      return SLOTS.filter((_, index) => index % 2 === 0).map((slot, index) => ({
        key: `decorative-${index}`,
        slot,
        color: CATEGORIES[(index * 5 + 2) % CATEGORIES.length].color,
        delay: (index % 7) * 0.14,
      }));
    }

    const latest = [...thanks]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, SLOTS.length)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    const occupied = new Set<number>();
    const result: Ornament[] = [];
    for (const item of latest) {
      let index = hashString(item.id) % SLOTS.length;
      let guard = 0;
      while (occupied.has(index) && guard < SLOTS.length) {
        index = (index + 1) % SLOTS.length;
        guard += 1;
      }
      if (guard >= SLOTS.length) break;
      occupied.add(index);
      result.push({
        key: item.id,
        slot: SLOTS[index],
        color: categoryColorFor(item),
        thanks: item,
        delay: 0,
      });
    }
    return result;
  }, [decorative, thanks]);

  const handleKeyDown = (
    event: KeyboardEvent<SVGGElement>,
    item: Thanks,
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect?.(item);
    }
  };

  return (
    <svg
      className={cn('gratitude-tree', className)}
      viewBox="0 0 640 760"
      preserveAspectRatio="xMidYMid meet"
      role={decorative ? undefined : 'group'}
      aria-label={decorative ? undefined : 'Ёлка благодарностей'}
      aria-hidden={decorative || undefined}
    >
      <title>Ёлка тёплых слов</title>
      <defs>
        <linearGradient id={`${uid}-tree`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d755c" />
          <stop offset="55%" stopColor="#12513f" />
          <stop offset="100%" stopColor="#082d25" />
        </linearGradient>
        <linearGradient id={`${uid}-tree-light`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2e9877" stopOpacity="0.55" />
          <stop offset="60%" stopColor="#155c48" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-trunk`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4a2f19" />
          <stop offset="50%" stopColor="#7a512b" />
          <stop offset="100%" stopColor="#3a2311" />
        </linearGradient>
        <linearGradient id={`${uid}-star`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff8dc" />
          <stop offset="48%" stopColor="#ffe6a3" />
          <stop offset="100%" stopColor="#d79c3d" />
        </linearGradient>
        <linearGradient id={`${uid}-gift-red`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e06b76" />
          <stop offset="100%" stopColor="#9b3542" />
        </linearGradient>
        <linearGradient id={`${uid}-gift-blue`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7fc9e8" />
          <stop offset="100%" stopColor="#2c6f8e" />
        </linearGradient>
        <linearGradient id={`${uid}-gift-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe0a0" />
          <stop offset="100%" stopColor="#b77b2e" />
        </linearGradient>
        <radialGradient id={`${uid}-aura`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f5c56b" stopOpacity="0.22" />
          <stop offset="46%" stopColor="#2f9a79" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#071426" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-shine`} cx="30%" cy="24%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
          <stop offset="48%" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.16" />
        </radialGradient>
        <radialGradient id={`${uid}-ground`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#bfe6ff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#bfe6ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-star-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffe6a3" stopOpacity="0.8" />
          <stop offset="50%" stopColor="#f5c56b" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#f5c56b" stopOpacity="0" />
        </radialGradient>
        <filter id={`${uid}-glow`} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="3.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse
        className="gratitude-tree__aura"
        cx="320"
        cy="430"
        rx="288"
        ry="316"
        fill={`url(#${uid}-aura)`}
        opacity={0.2 + clamped * 0.62}
      />

      <ellipse
        cx="320"
        cy="706"
        rx="255"
        ry="30"
        fill={`url(#${uid}-ground)`}
      />

      <g className="gratitude-tree__sway">
        <ellipse
          cx="320"
          cy="55"
          rx={70 + clamped * 34}
          ry={70 + clamped * 34}
          fill={`url(#${uid}-star-glow)`}
          opacity={finale ? 0.9 : clamped * 0.45}
        />

        <path
          d="M320 18 L330 44 L358 46 L336 64 L344 92 L320 76 L296 92 L304 64 L282 46 L310 44 Z"
          fill={`url(#${uid}-star)`}
          className={cn('tree-star', (finale || clamped >= 1) && 'tree-star--lit')}
          opacity={0.52 + clamped * 0.48}
          filter={`url(#${uid}-glow)`}
        />

        <rect x="301" y="598" width="38" height="72" rx="9" fill={`url(#${uid}-trunk)`} />
        <path d="M306 606 Q310 640 306 664" stroke="#ae7a43" strokeOpacity="0.35" strokeWidth="2" fill="none" />

        <g
          className="tree-tier"
          style={{ filter: `brightness(${0.94 + clamped * 0.18})` } as CSSProperties}
        >
          <path
            d="M320 92 L392 245 Q376 238 360 247 Q346 238 334 250 Q326 244 320 253 Q314 244 306 250 Q294 238 280 247 Q264 238 248 245 Z"
            fill={`url(#${uid}-tree)`}
          />
          <path
            d="M320 92 L392 245 Q376 238 360 247 Q346 238 334 250 Q326 244 320 253 Q314 244 306 250 Q294 238 280 247 Q264 238 248 245 Z"
            fill={`url(#${uid}-tree-light)`}
          />
          <path
            d="M248 245 Q264 238 280 247 Q294 238 306 250 Q314 244 320 253 Q326 244 334 250 Q346 238 360 247 Q376 238 392 245"
            fill="none"
            stroke="#d7f0e7"
            strokeOpacity="0.5"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          <path
            d="M320 165 L438 360 Q420 352 402 363 Q386 354 370 366 Q354 357 338 368 Q328 362 320 372 Q312 362 302 368 Q286 357 270 366 Q254 354 238 363 Q220 352 202 360 Z"
            fill={`url(#${uid}-tree)`}
          />
          <path
            d="M320 165 L438 360 Q420 352 402 363 Q386 354 370 366 Q354 357 338 368 Q328 362 320 372 Q312 362 302 368 Q286 357 270 366 Q254 354 238 363 Q220 352 202 360 Z"
            fill={`url(#${uid}-tree-light)`}
          />
          <path
            d="M202 360 Q220 352 238 363 Q254 354 270 366 Q286 357 302 368 Q312 362 320 372 Q328 362 338 368 Q354 357 370 366 Q386 354 402 363 Q420 352 438 360"
            fill="none"
            stroke="#d7f0e7"
            strokeOpacity="0.42"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          <path
            d="M320 260 L486 480 Q466 470 446 482 Q426 472 406 486 Q386 474 366 490 Q348 480 330 492 Q320 486 310 492 Q292 480 274 490 Q254 474 234 486 Q214 472 194 482 Q174 470 154 480 Z"
            fill={`url(#${uid}-tree)`}
          />
          <path
            d="M320 260 L486 480 Q466 470 446 482 Q426 472 406 486 Q386 474 366 490 Q348 480 330 492 Q320 486 310 492 Q292 480 274 490 Q254 474 234 486 Q214 472 194 482 Q174 470 154 480 Z"
            fill={`url(#${uid}-tree-light)`}
          />
          <path
            d="M154 480 Q174 470 194 482 Q214 472 234 486 Q254 474 274 490 Q292 480 310 492 Q320 486 330 492 Q348 480 366 490 Q386 474 406 486 Q426 472 446 482 Q466 470 486 480"
            fill="none"
            stroke="#d7f0e7"
            strokeOpacity="0.38"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          <path
            d="M320 348 L548 630 Q526 620 504 634 Q482 622 460 638 Q438 626 416 642 Q394 630 372 646 Q350 634 328 650 Q320 644 312 650 Q290 634 268 646 Q246 630 224 642 Q202 626 180 638 Q158 622 136 634 Q114 620 92 630 Z"
            fill={`url(#${uid}-tree)`}
          />
          <path
            d="M320 348 L548 630 Q526 620 504 634 Q482 622 460 638 Q438 626 416 642 Q394 630 372 646 Q350 634 328 650 Q320 644 312 650 Q290 634 268 646 Q246 630 224 642 Q202 626 180 638 Q158 622 136 634 Q114 620 92 630 Z"
            fill={`url(#${uid}-tree-light)`}
          />
          <path
            d="M92 630 Q114 620 136 634 Q158 622 180 638 Q202 626 224 642 Q246 630 268 646 Q290 634 312 650 Q320 644 328 650 Q350 634 372 646 Q394 630 416 642 Q438 626 460 638 Q482 622 504 634 Q526 620 548 630"
            fill="none"
            stroke="#d7f0e7"
            strokeOpacity="0.34"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>

        <g style={{ opacity: 0.38 + clamped * 0.62 } as CSSProperties}>
          <path
            className="tree-garland"
            d="M254 220 Q292 242 320 226 Q352 208 388 236"
          />
          <path
            className="tree-garland tree-garland--ice"
            d="M210 335 Q260 362 320 344 Q380 324 424 354"
            style={{ opacity: 0.6 }}
          />
          <path
            className="tree-garland"
            d="M160 458 Q220 492 284 468 Q346 446 404 478 Q438 498 474 476"
          />
          <path
            className="tree-garland tree-garland--ice"
            d="M118 588 Q188 622 258 596 Q320 572 382 604 Q442 634 516 594"
            style={{ opacity: 0.55 }}
          />
        </g>

        <g style={{ opacity: 0.4 + clamped * 0.6 } as CSSProperties}>
          {[
            [254, 220],
            [320, 226],
            [388, 236],
            [210, 335],
            [320, 344],
            [424, 354],
            [160, 458],
            [284, 468],
            [404, 478],
            [474, 476],
            [118, 588],
            [258, 596],
            [382, 604],
            [516, 594],
          ].map(([cx, cy], index) => (
            <circle
              key={`${cx}-${cy}`}
              className="tree-bulb"
              cx={cx}
              cy={cy}
              r={index % 3 === 0 ? 2.6 : 2.1}
              fill={index % 4 === 0 ? '#c9edff' : '#ffe6a8'}
              filter={`url(#${uid}-glow)`}
            />
          ))}
        </g>

        {ornaments.map((ornament) => {
          const { slot } = ornament;
          const item = ornament.thanks;
          const label = item
            ? `Спасибо для ${item.toName}${
                item.fromName ? ` от ${item.fromName}` : ' от тайного коллеги'
              }`
            : undefined;

          return (
            <g
              key={ornament.key}
              transform={`translate(${slot.x} ${slot.y})`}
              className={cn(
                'tree-ornament',
                !interactive && 'tree-ornament--decorative',
              )}
              role={interactive && item ? 'button' : undefined}
              tabIndex={interactive && item ? 0 : undefined}
              aria-label={interactive ? label : undefined}
              onClick={
                interactive && item ? () => onSelect?.(item) : undefined
              }
              onKeyDown={
                interactive && item
                  ? (event) => handleKeyDown(event, item)
                  : undefined
              }
              style={{ '--delay': `${ornament.delay}s` } as CSSProperties}
            >
              {item && !decorative && <title>{label}</title>}
              <circle
                className="tree-ornament__focus-ring"
                r={slot.size + 7}
              />
              <circle r={slot.size + 12} fill="transparent" />
              <g className="tree-ornament__scale">
                <circle
                  r={slot.size}
                  fill={ornament.color}
                  stroke="rgba(0,0,0,0.28)"
                  strokeWidth="0.8"
                />
                <circle
                  r={slot.size}
                  fill={`url(#${uid}-shine)`}
                  opacity="0.72"
                />
                <ellipse
                  cx={-slot.size * 0.3}
                  cy={-slot.size * 0.32}
                  rx={slot.size * 0.27}
                  ry={slot.size * 0.15}
                  fill="rgba(255,255,255,0.62)"
                  transform="rotate(-35)"
                />
                <rect
                  x={-slot.size * 0.26}
                  y={-slot.size - 3}
                  width={slot.size * 0.52}
                  height="4"
                  rx="2"
                  fill="#d9b36a"
                />
                <circle
                  cx="0"
                  cy={-slot.size - 3}
                  r="2.2"
                  fill="none"
                  stroke="#d9b36a"
                  strokeWidth="1"
                />
              </g>
            </g>
          );
        })}

        <g>
          <g className="tree-gift" transform="translate(178 662)">
            <rect x="0" y="0" width="52" height="38" rx="4" fill={`url(#${uid}-gift-red)`} />
            <rect x="20" y="0" width="12" height="38" fill={`url(#${uid}-gift-gold)`} />
            <rect x="0" y="16" width="52" height="8" fill={`url(#${uid}-gift-gold)`} />
            <path d="M26 16 C14 4 6 10 10 16 C14 20 22 18 26 16 Z" fill="#ffe6a3" />
            <path d="M26 16 C38 4 46 10 42 16 C38 20 30 18 26 16 Z" fill="#ffe6a3" />
          </g>
          <g className="tree-gift" transform="translate(286 676)">
            <rect x="0" y="0" width="44" height="30" rx="4" fill={`url(#${uid}-gift-blue)`} />
            <rect x="17" y="0" width="10" height="30" fill="#d8f1ff" opacity="0.75" />
            <rect x="0" y="12" width="44" height="6" fill="#d8f1ff" opacity="0.75" />
            <circle cx="22" cy="15" r="4" fill="#ffe6a3" />
          </g>
          <g className="tree-gift" transform="translate(392 668)">
            <rect x="0" y="0" width="46" height="34" rx="4" fill={`url(#${uid}-gift-gold)`} />
            <rect x="18" y="0" width="10" height="34" fill="#a34a54" opacity="0.8" />
            <rect x="0" y="13" width="46" height="7" fill="#a34a54" opacity="0.8" />
            <path d="M23 13 C10 2 4 8 8 13 C12 17 19 15 23 13 Z" fill="#ffe6a3" />
            <path d="M23 13 C36 2 42 8 38 13 C34 17 27 15 23 13 Z" fill="#ffe6a3" />
          </g>
        </g>

        {[
          [150, 285, 0],
          [486, 330, 1.1],
          [120, 515, 2.2],
          [508, 520, 0.7],
          [215, 120, 1.7],
          [430, 150, 2.8],
          [355, 565, 1.4],
        ].map(([x, y, delay], index) => (
          <path
            key={`sparkle-${index}`}
            className="tree-sparkle"
            d={`M${x} ${y - 4} L${x + 1.2} ${y - 1.2} L${x + 4} ${y} L${x + 1.2} ${y + 1.2} L${x} ${y + 4} L${x - 1.2} ${y + 1.2} L${x - 4} ${y} L${x - 1.2} ${y - 1.2} Z`}
            fill="#ffe6a3"
            opacity="0.7"
            style={{ '--delay': `${delay}s` } as CSSProperties}
          />
        ))}
      </g>

      <ellipse
        cx="320"
        cy="708"
        rx="280"
        ry="24"
        fill="#bfe6ff"
        opacity="0.07"
      />
    </svg>
  );
}

function categoryColorFor(item: Thanks): string {
  return CATEGORY_MAP[item.category]?.color ?? CATEGORY_MAP.other.color;
}
