import type { IconName } from '@/components/icon-name';

/** The admin panel's sections, in menu order. The ids are the `section` of `/admin?section=…` (ADR-0028). */
export const ADMIN_SECTIONS = ['reports', 'feedback', 'blocked', 'premium', 'ad-free', 'notices', 'ai-usage', 'log'] as const;
export type AdminSection = (typeof ADMIN_SECTIONS)[number];

export const ADMIN_SECTION_ICONS: Record<AdminSection, IconName> = {
  reports: 'Flag',
  feedback: 'MessageSquare',
  blocked: 'Ban',
  premium: 'HandCoins',
  'ad-free': 'BadgeCheck',
  notices: 'Bell',
  'ai-usage': 'Sparkles',
  log: 'ScrollText',
};

/** The section a URL names; null for none or an unknown one. */
export function adminSectionOf(param: string | string[] | undefined): AdminSection | null {
  return ADMIN_SECTIONS.find((section) => section === param) ?? null;
}

const SIDEBAR_MIN_WIDTH = 768;

/** A wide window shows the menu beside the section; a narrow one shows the menu or the section, never both. */
export const fitsAdminSidebar = (windowWidth: number) => windowWidth >= SIDEBAR_MIN_WIDTH;
