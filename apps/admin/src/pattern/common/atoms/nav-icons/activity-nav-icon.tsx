'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { History } from 'lucide-react';
import { NAV_ICON_ACTIVE, NAV_ICON_INACTIVE } from '@/lib/constants';
import { APP_ROUTES } from '@/lib/routes';
import { IIconProps } from '@/types';

// Activity log: lucide History, coloured like the other nav icons.
export const ActivityNavIcon = ({ className }: IIconProps) => {
  const pathname = usePathname();
  const [color, setColor] = useState<string>(NAV_ICON_INACTIVE);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    setColor(
      pathname.startsWith(APP_ROUTES.activity)
        ? NAV_ICON_ACTIVE
        : NAV_ICON_INACTIVE
    );
  }, [pathname]);

  const displayColor = isHovered ? 'var(--secondary)' : color;

  return (
    <History
      className={className}
      color="currentColor"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    />
  );
};
