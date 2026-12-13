import { useEffect, useState, type CSSProperties } from 'react';
import { cn, getInitials, hashString } from '../lib/format';

const GRADIENTS: Array<[string, string]> = [
  ['#2b6b58', '#0b3040'],
  ['#6b3f63', '#251a3f'],
  ['#8a5a32', '#2a1b12'],
  ['#2b5a7a', '#0c2236'],
  ['#6b4a2a', '#241710'],
  ['#4a4a86', '#141a38'],
  ['#3f6b47', '#172b20'],
  ['#7a3e4a', '#2a1620'],
];

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

interface AvatarProps {
  name: string;
  photoUrl?: string | null;
  size?: AvatarSize;
  ring?: boolean;
  decorative?: boolean;
  className?: string;
}

export function Avatar({
  name,
  photoUrl,
  size = 'md',
  ring = false,
  decorative = false,
  className,
}: AvatarProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const gradient = GRADIENTS[hashString(name) % GRADIENTS.length];
  const showImage = Boolean(photoUrl) && !imageFailed;

  useEffect(() => {
    setImageFailed(false);
  }, [photoUrl]);

  return (
    <span
      className={cn('avatar', `avatar--${size}`, ring && 'avatar--ring', className)}
      style={
        {
          '--avatar-a': gradient[0],
          '--avatar-b': gradient[1],
        } as CSSProperties
      }
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
    >
      {showImage ? (
        <img
          src={photoUrl ?? ''}
          alt=""
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span className="avatar__initials" aria-hidden="true">
          {getInitials(name)}
        </span>
      )}
      <span className="avatar__shine" aria-hidden="true" />
    </span>
  );
}
