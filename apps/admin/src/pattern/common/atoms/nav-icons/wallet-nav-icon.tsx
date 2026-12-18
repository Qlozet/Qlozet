'use client';

import React, { useEffect, useState } from 'react';
import { IIconProps } from '@/types';
import { usePathname } from 'next/navigation';
import { NAV_ICON_ACTIVE, NAV_ICON_INACTIVE } from '@/lib/constants';
import { APP_ROUTES } from '@/lib/routes';

export const WalletNavIcon = ({ width, height }: IIconProps) => {
  const pathname = usePathname();
  const [color, setColor] = useState<string>(`${NAV_ICON_INACTIVE}`);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (
      pathname.startsWith(`${APP_ROUTES.wallet}`) ||
      pathname.startsWith(`${APP_ROUTES.payments}`)
    ) {
      setColor(`${NAV_ICON_ACTIVE}`);
    } else {
      setColor(`${NAV_ICON_INACTIVE}`);
    }
  }, [pathname]);

  const displayColor = isHovered ? 'var(--secondary)' : color;

  return (
    <>
      <svg
        width={width ?? '24'}
        height={height ?? '24'}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <path
          d="M7 4.5H17C18.4234 4.5 19.5335 4.85572 20.2852 5.55371C21.0301 6.24547 21.5 7.34538 21.5 9V15.0098C21.5 16.6643 21.03 17.7643 20.2852 18.4561C19.5335 19.154 18.4234 19.5098 17 19.5098H10.8096C10.9248 19.0807 10.9892 18.6418 11 18.1934C11.0763 15.2841 8.97857 12.6223 6.09766 12.1074H6.09668C4.80578 11.8797 3.57338 12.0635 2.50293 12.5547C2.50171 12.5552 2.50072 12.5554 2.5 12.5557V9C2.5 7.34538 2.96994 6.24547 3.71484 5.55371C4.46652 4.85572 5.57665 4.5 7 4.5ZM18.5 8.75C17.8139 8.75 17.25 9.31386 17.25 10V14C17.25 14.6861 17.8139 15.25 18.5 15.25C19.1861 15.25 19.75 14.6861 19.75 14V10C19.75 9.31386 19.1861 8.75 18.5 8.75ZM12 9C10.3439 9 9 10.3439 9 12C9 13.6561 10.3439 15 12 15C13.6561 15 15 13.6561 15 12C15 10.3439 13.6561 9 12 9Z"
          fill="currentColor"
          stroke="currentColor"
        />
        <path
          d="M5 14.5C6.93386 14.5 8.5 16.0661 8.5 18C8.5 18.6563 8.31605 19.2758 7.99414 19.7979L7.99023 19.8047C7.387 20.8186 6.27715 21.5 5 21.5C3.80253 21.5 2.75253 20.9008 2.12891 19.9902L2.00977 19.8047L2.00586 19.7979L1.8916 19.5977C1.64069 19.1204 1.5 18.5743 1.5 18C1.5 16.0661 3.06614 14.5 5 14.5ZM5 15.2695C4.31401 15.2695 3.75026 15.8336 3.75 16.5195V16.7305H3.50977C2.82373 16.7306 2.25977 17.2944 2.25977 17.9805C2.26002 18.6663 2.82389 19.2303 3.50977 19.2305H3.75V19.5098C3.75 20.1959 4.31386 20.7598 5 20.7598C5.68614 20.7598 6.25 20.1959 6.25 19.5098V19.2305H6.49023C7.19044 19.2303 7.73998 18.662 7.74023 17.9805C7.74023 17.2944 7.17627 16.7306 6.49023 16.7305H6.25V16.5195C6.24974 15.8336 5.68599 15.2695 5 15.2695Z"
          fill="currentColor"
          stroke="currentColor"
        />
      </svg>
    </>
  );
};
