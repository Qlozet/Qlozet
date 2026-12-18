'use client';

import NavLink from '../molecules/nav-link';
import BrandLogo from '../molecules/brand-logo';
import { APP_ROUTES } from '@/lib/routes';
import type { ConsoleResource } from '@/lib/access';
import { useConsoleAccess } from '@/lib/hooks/use-console-access';
import { DashboardNavIcon } from '../atoms/nav-icons/dashboard-nav-icon';
import { VendorsNavIcon } from '../atoms/nav-icons/vendors-nav-icon';
import { CustomersNavIcon } from '../atoms/nav-icons/customers-nav-icon';
import { WaitlistNavIcon } from '../atoms/nav-icons/waitlist-nav-icon';
import { MeasurementsNavIcon } from '../atoms/nav-icons/measurements-nav-icon';
import { ProductsNavIcon } from '../atoms/nav-icons/products-nav-icon';
import { ProductsClothsNavIcon } from '../atoms/nav-icons/products-cloths-nav-icon';
import { ProductsAccessoriesNavIcon } from '../atoms/nav-icons/products-accessories-nav-icon';
import { ProductsFabricsNavIcon } from '../atoms/nav-icons/products-fabrics-nav-icon';
import { CollectionsNavIcon } from '../atoms/nav-icons/collections-nav-icon';
import { StylesNavIcon } from '../atoms/nav-icons/styles-nav-icon';
import { TaxonomyNavIcon } from '../atoms/nav-icons/taxonomy-nav-icon';
import { TemplatesNavIcon } from '../atoms/nav-icons/templates-nav-icon';
// Hidden from the nav for now — see the commented-out entries in `menuItems`.
// import { StaticPageNavIcon } from '../atoms/nav-icons/static-page-nav-icon';
// import { MarketingNavIcon } from '../atoms/nav-icons/marketing-nav-icon';
import { AdminNavIcon } from '../atoms/nav-icons/admin-nav-icon';
import { ActivityNavIcon } from '../atoms/nav-icons/activity-nav-icon';
// import { PaymentNavIcon } from '../atoms/nav-icons/payment-nav-icon';
import { DisputesNavIcon } from '../atoms/nav-icons/disputes-nav-icon';
import { WalletNavIcon } from '../atoms/nav-icons/wallet-nav-icon';
import { NotificationsNavIcon } from '../atoms/nav-icons/notifications-nav-icon';
// import { PerformanceNavIcon } from '../atoms/nav-icons/performance-nav-icon';
import { SupportNavIcon } from '../atoms/nav-icons/support-nav-icon';
import { HelpCenterNavIcon } from '../atoms/nav-icons/help-center-nav-icon';
import { SettingsNavIcon } from '../atoms/nav-icons/settings-nav-icon';
// import { FeedbackNavIcon } from '../atoms/nav-icons/feedback-nav-icon';
// import { HelpNavIcon } from '../atoms/nav-icons/help-nav-icon';
import LogoutBtn from '../molecules/logout-btn';
import { ThemeToggle } from '../molecules/theme-toggle';
import { ThemeToggleSwitch } from '../molecules/theme-toggle-switch';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import NiceModal from '@ebay/nice-modal-react';
import { cn } from '@/lib/utils';
import { WorkInProgressModal } from '../organisms/work-in-progress-modal';

// Shared styling so the "Work in Progress" trigger buttons match NavLink
const navItemClass =
  'w-fit 2xl:w-full flex items-center gap-3 px-2 2xl:px-4 py-2 2xl:py-3 text-grey4 dark:text-gray-400 [&_svg]:text-[#ACB5BD] hover:text-secondary dark:hover:text-white hover:[&_svg]:text-secondary dark:hover:[&_svg]:text-white transition-colors text-sm font-normal duration-300 cursor-pointer text-left outline-none';

// Routes whose pages are built and should navigate normally; everything else
// still opens the "Work in Progress" modal.
const ENABLED_ROUTES: string[] = [
  APP_ROUTES.dashboard,
  APP_ROUTES.vendors,
  APP_ROUTES.customers,
  APP_ROUTES.waitlist,
  APP_ROUTES.measurements,
  APP_ROUTES.admin,
  APP_ROUTES.activity,
  APP_ROUTES.orders,
  APP_ROUTES.disputes,
  APP_ROUTES.payments,
  APP_ROUTES.productsCloth,
  APP_ROUTES.productsFabrics,
  APP_ROUTES.productsAccessories,
  APP_ROUTES.productsCollections,
  APP_ROUTES.productsCollectionsCreate,
  APP_ROUTES.productsStyles,
  APP_ROUTES.productsStylesBulk,
  APP_ROUTES.productsTaxonomy,
  APP_ROUTES.productsTemplates,
  APP_ROUTES.notifications,
  APP_ROUTES.support,
  APP_ROUTES.helpCenter,
  APP_ROUTES.settings,
];

interface SidebarNavProps {
  /**
   * Drawer mode. The desktop rail collapses to icons below 2xl and leans on
   * tooltips; inside the mobile drawer there is room for labels, so they are
   * always shown and the tooltips are suppressed.
   */
  expanded?: boolean;
  /** Fired after any nav item is activated, so the drawer can close itself. */
  onNavigate?: () => void;
}

// The nav itself, shared by the desktop rail and the mobile drawer so the menu
// is defined once.
export const SidebarNav = ({
  expanded = false,
  onNavigate,
}: SidebarNavProps) => {
  const showWorkInProgress = () => {
    NiceModal.show(WorkInProgressModal);
    onNavigate?.();
  };

  // Hide the rows this account's role cannot view. Until access has loaded
  // every row shows; the server refuses what it must either way.
  const { canView } = useConsoleAccess();

  // Labels are permanent in the drawer, width-gated on the rail.
  const labelClass = expanded
    ? 'inline-block'
    : 'invisible hidden 2xl:visible 2xl:inline-block';
  const itemWidthClass = expanded ? 'w-full' : undefined;

  const allMenuItems: {
    icon: typeof DashboardNavIcon;
    label: string;
    href: string;
    /** The Edit Access row that opens this page; null when every role has it. */
    resource: ConsoleResource | null;
    subItems?: { icon: typeof DashboardNavIcon; label: string; href: string }[];
  }[] = [
    {
      icon: DashboardNavIcon,
      label: 'Dashboard',
      href: APP_ROUTES.dashboard,
      resource: 'dashboard',
    },
    {
      icon: VendorsNavIcon,
      label: 'Vendors',
      href: APP_ROUTES.vendors,
      resource: 'vendors',
    },
    {
      icon: CustomersNavIcon,
      label: 'Customers',
      href: APP_ROUTES.customers,
      resource: 'customers',
    },
    {
      icon: WaitlistNavIcon,
      label: 'Waitlist',
      href: APP_ROUTES.waitlist,
      resource: 'customers',
    },
    {
      icon: MeasurementsNavIcon,
      label: 'Measurements',
      href: APP_ROUTES.measurements,
      resource: 'dashboard',
    },
    {
      icon: ProductsNavIcon,
      label: 'Products',
      href: APP_ROUTES.products,
      resource: 'products',
      subItems: [
        {
          icon: ProductsClothsNavIcon,
          label: 'Clothing',
          href: APP_ROUTES.productsCloth,
        },
        {
          icon: ProductsAccessoriesNavIcon,
          label: 'Accessories',
          href: APP_ROUTES.productsAccessories,
        },
        {
          icon: ProductsFabricsNavIcon,
          label: 'Fabrics',
          href: APP_ROUTES.productsFabrics,
        },
        {
          icon: CollectionsNavIcon,
          label: 'Collections',
          href: APP_ROUTES.productsCollections,
        },
        {
          icon: StylesNavIcon,
          label: 'Styles',
          href: APP_ROUTES.productsStyles,
        },
        {
          icon: TaxonomyNavIcon,
          label: 'Taxonomy',
          href: APP_ROUTES.productsTaxonomy,
        },
        {
          icon: TemplatesNavIcon,
          label: 'Templates',
          href: APP_ROUTES.productsTemplates,
        },
      ],
    },
    // Static Page, Marketing, Payment, Performance, Feedback and Help are
    // hidden until those sections exist. Restore the commented-out entries
    // (and their icon imports above) to bring them back.
    // {
    //   icon: StaticPageNavIcon,
    //   label: 'Static Page',
    //   href: APP_ROUTES.staticPage,
    // },
    // {
    //   // TODO: replace placeholder sub-pages with the real Marketing sections
    //   icon: MarketingNavIcon,
    //   label: 'Marketing',
    //   href: APP_ROUTES.marketing,
    //   subItems: [
    //     {
    //       icon: MarketingNavIcon,
    //       label: 'Campaigns',
    //       href: `${APP_ROUTES.marketing}/campaigns`,
    //     },
    //     {
    //       icon: MarketingNavIcon,
    //       label: 'Promotions',
    //       href: `${APP_ROUTES.marketing}/promotions`,
    //     },
    //   ],
    // },
    {
      icon: AdminNavIcon,
      label: 'Admin',
      href: APP_ROUTES.admin,
      resource: 'admin-management',
    },
    {
      icon: ActivityNavIcon,
      label: 'Activity',
      href: APP_ROUTES.activity,
      resource: 'admin-management',
    },
    {
      icon: DisputesNavIcon,
      label: 'Disputes',
      href: APP_ROUTES.disputes,
      resource: 'orders',
    },
    {
      // Refunds held for a bank transfer and the provider balances.
      icon: WalletNavIcon,
      label: 'Payments',
      href: APP_ROUTES.payments,
      resource: 'payments',
    },
    // { icon: PaymentNavIcon, label: 'Payment', href: APP_ROUTES.payment },
    {
      icon: NotificationsNavIcon,
      label: 'Notifications',
      href: APP_ROUTES.notifications,
      // The inbox is the person's own; every role has one.
      resource: null,
    },
    // {
    //   // TODO: replace placeholder sub-pages with the real Performance sections
    //   icon: PerformanceNavIcon,
    //   label: 'Performance',
    //   href: APP_ROUTES.performance,
    //   subItems: [
    //     {
    //       icon: PerformanceNavIcon,
    //       label: 'Overview',
    //       href: APP_ROUTES.performance,
    //     },
    //     {
    //       icon: PerformanceNavIcon,
    //       label: 'Reports',
    //       href: `${APP_ROUTES.performance}/reports`,
    //     },
    //   ],
    // },
    {
      icon: SupportNavIcon,
      label: 'Support',
      href: APP_ROUTES.support,
      resource: 'tickets',
    },
    {
      icon: HelpCenterNavIcon,
      label: 'Help Center',
      href: APP_ROUTES.helpCenter,
      resource: 'blogs',
    },
    {
      icon: SettingsNavIcon,
      label: 'Settings',
      href: APP_ROUTES.settings,
      resource: 'settings',
    },
    // { icon: FeedbackNavIcon, label: 'Feedback', href: APP_ROUTES.feedback },
    // { icon: HelpNavIcon, label: 'Help', href: APP_ROUTES.help },
  ];
  const menuItems = allMenuItems.filter((item) => canView(item.resource));

  return (
    <div
      className={cn(
        'lg:w-[78px] xl:w-full h-full bg-sidebar flex flex-col gap-y-10 py-6 pl-[14px] pr-3 rounded-xl border shadow-[0px_4px_10px_#AEAEC026] transition-all duration-300',
        expanded && 'w-full lg:w-full rounded-none'
      )}
    >
      {/* Logo */}
      <div className="2xl:pl-4 shrink-0">
        <BrandLogo />
      </div>

      <div className="flex-1 min-h-0 flex flex-col items-center gap-y-9">
        {/* Menu Items. Only this list scrolls, so the theme toggle and log out
            below stay pinned to the bottom of the sidebar. */}
        <ScrollArea
          className={cn(
            'w-[47px] 2xl:w-full flex-1 min-h-0 [&>div>div]:w-full',
            expanded && 'w-full'
          )}
        >
          <nav className="w-full space-y-1">
            {menuItems?.map((item, idx) => {
              return item.subItems ? (
                <Accordion key={idx} type="single" collapsible>
                  <AccordionItem value="item-1" className="border-none">
                    <AccordionTrigger
                      className={cn(
                        'flex items-center justify-center 2xl:justify-start gap-x-0 2xl:gap-x-3 px-2 2xl:px-4 py-2 2xl:py-3 text-grey4 dark:text-gray-400 [&_svg]:text-[#ACB5BD] hover:text-secondary dark:hover:text-white hover:[&_svg]:text-secondary dark:hover:[&_svg]:text-white transition-colors text-sm font-normal data-[state=open]:text-primary dark:data-[state=open]:text-white data-[state=open]:[&_svg]:text-primary dark:data-[state=open]:[&_svg]:text-white hover:no-underline cursor-pointer border-none outline-none shadow-none duration-300',
                        expanded && 'w-full justify-start gap-x-3 px-4 py-3'
                      )}
                    >
                      <span>
                        {' '}
                        <item.icon className="w-5 h-5 transition-colors duration-75" />
                      </span>
                      <span className={labelClass}>{item.label}</span>
                    </AccordionTrigger>
                    <AccordionContent
                      className={cn(
                        'pl-2 2xl:pl-[30px] pb-0',
                        expanded && 'pl-[30px]'
                      )}
                    >
                      {item.subItems?.map((subItem) => (
                        <Tooltip key={subItem.label}>
                          <TooltipTrigger asChild>
                            {ENABLED_ROUTES.includes(subItem.href) ? (
                              <NavLink
                                href={subItem.href}
                                className={itemWidthClass}
                                onToggle={onNavigate}
                              >
                                <subItem.icon className="w-5 h-5 transition-colors duration-75 " />
                                <span className={labelClass}>
                                  {subItem.label}
                                </span>
                              </NavLink>
                            ) : (
                              <button
                                type="button"
                                onClick={showWorkInProgress}
                                className={cn(navItemClass, itemWidthClass)}
                              >
                                <subItem.icon className="w-5 h-5 transition-colors duration-75 " />
                                <span className={labelClass}>
                                  {subItem.label}
                                </span>
                              </button>
                            )}
                          </TooltipTrigger>
                          <TooltipContent
                            className={cn(
                              '2xl:hidden 2xl:invisible',
                              expanded && 'hidden'
                            )}
                          >
                            {subItem.label}
                          </TooltipContent>
                        </Tooltip>
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              ) : (
                <Tooltip key={item.label}>
                  <TooltipTrigger asChild>
                    {ENABLED_ROUTES.includes(item.href) ? (
                      <NavLink
                        href={item.href}
                        exact={item.href === APP_ROUTES.dashboard}
                        className={itemWidthClass}
                        onToggle={onNavigate}
                      >
                        <item.icon className="w-5 h-5" />
                        <span className={labelClass}>{item.label}</span>
                      </NavLink>
                    ) : (
                      <button
                        type="button"
                        onClick={showWorkInProgress}
                        className={cn(navItemClass, itemWidthClass)}
                      >
                        <item.icon className="w-5 h-5" />
                        <span className={labelClass}>{item.label}</span>
                      </button>
                    )}
                  </TooltipTrigger>
                  <TooltipContent
                    className={cn(
                      '2xl:hidden 2xl:invisible',
                      expanded && 'hidden'
                    )}
                  >
                    {item.label}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </nav>
        </ScrollArea>

        {/* Bottom Section, pinned below the scrolling menu. */}
        <div
          className={cn(
            'w-[47px] 2xl:w-full shrink-0 flex flex-col items-center gap-y-2',
            expanded && 'w-full'
          )}
        >
          {/* Theme. The labelled button needs room for its text, so the rail
              falls back to the compact switch until 2xl; the drawer always has
              the width. Gated in CSS rather than on a measured screen size, so
              the server and client render the same markup. */}
          {expanded ? (
            <ThemeToggle />
          ) : (
            <>
              <div className="hidden 2xl:block w-full">
                <ThemeToggle />
              </div>
              <div className="2xl:hidden">
                <ThemeToggleSwitch />
              </div>
            </>
          )}

          {/* Log out */}
          <LogoutBtn expanded={expanded} />
        </div>
      </div>
    </div>
  );
};

// Desktop rail. Hidden below lg, where the drawer in the top bar takes over.
export const Sidebar = () => (
  <div className="invisible hidden lg:block lg:visible lg:w-fit 2xl:w-[260px] lg:h-screen lg:pl-6 lg:py-6 lg:pr-1 transition-all duration-300">
    <SidebarNav />
  </div>
);
