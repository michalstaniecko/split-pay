import { useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { adminFeedbackQuery } from '@/features/feedback/feedback-query';
import { ADMIN_SECTIONS, type AdminSection } from './admin-sections';
import { adminReportsQuery } from './moderation-query';

export function useAdminSectionLabels(): Record<AdminSection, string> {
  const { t } = useLingui();
  return {
    reports: t`Zgłoszenia`,
    feedback: t`Opinie użytkowników`,
    blocked: t`Zablokowane konta`,
    premium: t`Premium`,
    'ad-free': t`Konta bez reklam`,
    notices: t`Powiadomienia w aplikacji`,
    'ai-usage': t`Zużycie AI`,
    log: t`Dziennik działań`,
  };
}

export interface AdminMenuItem {
  section: AdminSection;
  label: string;
  /** How many items wait for an admin's decision; undefined when none do. */
  waiting?: number;
}

export function useAdminMenu(): AdminMenuItem[] {
  const labels = useAdminSectionLabels();
  const reports = useQuery(adminReportsQuery());
  const feedback = useQuery(adminFeedbackQuery());
  const waiting: Partial<Record<AdminSection, number>> = {
    reports: reports.data?.length,
    feedback: feedback.data?.feedback.length,
  };
  return ADMIN_SECTIONS.map((section) => ({
    section,
    label: labels[section],
    waiting: waiting[section] || undefined,
  }));
}
