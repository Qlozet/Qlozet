'use client';

import React from 'react';
import Image from 'next/image';
import Logo from '@/components/Logo';
import signupImage from '@/public/assets/image/Auth-image.png';
import mobileStrip from '@/public/assets/image/auth-mobile-strip.png';
import {
  AuthAlertWidget,
  AuthAlertWidgetProps,
} from '../molecules/auth-alert-widget';
import { If } from '@/pattern/common/atoms/If';

interface AuthLayoutProps extends AuthAlertWidgetProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  showImage?: boolean;
  className?: string;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  children,
  title,
  subtitle,
  showImage = true,
  isError,
  alertTitle,
  alertDescription,
  className = '',
}) => {
  return (
    <section
      className={`relative h-dvh w-full min-w-0 overflow-y-auto bg-accent dark:bg-background ${className}`}
    >
      {/* Phones: light page, logo, a strip of store photos, then the form.
          Desktop: the form beside the large photo grid. */}
      <div className="flex min-h-full w-full flex-col items-center justify-start px-5 pb-10 pt-7 lg:flex-row lg:items-center lg:justify-center lg:gap-10 lg:px-[42px] lg:py-[75px]">
        {/* Phone header */}
        <div className="mb-7 flex w-full max-w-[424px] flex-col gap-6 lg:hidden">
          <div className="dark:hidden">
            <Logo brown={true} />
          </div>
          <div className="hidden dark:block">
            <Logo white={true} />
          </div>
          {showImage && (
            <Image
              src={mobileStrip}
              alt=""
              aria-hidden
              priority
              sizes="(max-width: 480px) 100vw, 424px"
              className="h-auto w-full"
            />
          )}
        </div>

        {/* Form Container */}
        <div className="w-full max-w-[424px]">
          {/* Desktop Logo */}
          <div className="mb-8 hidden lg:block">
            <div className="dark:hidden">
              <Logo brown={true} />
            </div>
            <div className="hidden dark:block">
              <Logo white={true} />
            </div>
          </div>

          <If isTrue={isError ?? false}>
            <AuthAlertWidget
              isError={isError}
              alertTitle={alertTitle}
              alertDescription={alertDescription}
            />
          </If>

          {/* Title Section */}
          <div className="mb-6 lg:mb-8">
            <h1 className="text-[1.65rem] leading-tight lg:text-[2rem] lg:leading-normal font-medium font-poppins text-primary dark:text-white mb-2">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm font-normal text-gray-600 dark:text-gray-400">
                {subtitle}
              </p>
            )}
          </div>

          {/* Form Content */}
          {children}
        </div>

        {/* Image Container */}
        {showImage && (
          <div className="relative hidden h-[810px] w-full max-w-[878px] flex-1 lg:block">
            <Image
              src={signupImage}
              alt="Authentication"
              fill
              className="object-cover"
            />
          </div>
        )}
      </div>
    </section>
  );
};
