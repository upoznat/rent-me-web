import { useEffect, useState } from 'react';

interface OwnerAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<OwnerAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-24 h-24 text-2xl',
};

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'OG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function OwnerAvatar({
  name,
  avatarUrl,
  size = 'md',
  className = '',
}: OwnerAvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [avatarUrl]);

  const sizeClass = SIZE_CLASSES[size];

  if (avatarUrl && !failed) {
    return (
      <div
        className={`${sizeClass} rounded-full overflow-hidden bg-[#ECEFF3] dark:bg-[#1E293B] border border-[#E5E7EB] dark:border-[#334155] shrink-0 ${className}`}
      >
        <img
          src={avatarUrl}
          alt={`Profilna slika — ${name}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={`Inicijali oglašivača ${name}`}
      className={`${sizeClass} rounded-full bg-[#EFF6FF] dark:bg-[#1D4ED8]/25 border border-[#DBEAFE] dark:border-[#1E3A8A] text-[#1D4ED8] dark:text-[#93C5FD] font-bold flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
