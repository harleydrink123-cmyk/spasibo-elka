import { useMemo, type CSSProperties } from 'react';
import { mulberry32 } from '../lib/format';

export function StarField() {
  const stars = useMemo(() => {
    const random = mulberry32(20261231);
    return Array.from({ length: 72 }, () => ({
      left: `${(random() * 100).toFixed(2)}%`,
      top: `${(random() * 88).toFixed(2)}%`,
      size: `${(0.8 + random() * 2.2).toFixed(2)}px`,
      duration: `${(3 + random() * 5.5).toFixed(2)}s`,
      delay: `${(-random() * 8).toFixed(2)}s`,
    }));
  }, []);

  return (
    <div className="app-bg__stars" aria-hidden="true">
      {stars.map((star, index) => (
        <span
          key={index}
          className="star"
          style={
            {
              left: star.left,
              top: star.top,
              '--star-size': star.size,
              '--star-duration': star.duration,
              '--star-delay': star.delay,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
