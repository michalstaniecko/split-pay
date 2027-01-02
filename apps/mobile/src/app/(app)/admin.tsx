import { useLingui } from '@lingui/react/macro';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useNavigationState } from 'expo-router/react-navigation';
import { Platform, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { FeedbackSection } from '@/features/feedback/feedback-section';
import { AdminLogSection } from '@/features/moderation/admin-log-section';
import { AdminMenuList, AdminSidebar } from '@/features/moderation/admin-menu';
import { type AdminSection, adminSectionOf, fitsAdminSidebar } from '@/features/moderation/admin-sections';
import { AiUsageSection } from '@/features/moderation/ai-usage-section';
import { BlockedAccountsSection } from '@/features/moderation/blocked-accounts-section';
import { AdFreeSection, PremiumSection } from '@/features/moderation/entitlement-grants-section';
import { NoticesSection } from '@/features/moderation/notices-section';
import { ReportsSection } from '@/features/moderation/reports-section';
import { useAdminSectionLabels } from '@/features/moderation/use-admin-menu';

const openSection = (section: AdminSection) => router.push({ pathname: '/admin', params: { section } });
const openAccountLog = (account: string) => router.push({ pathname: '/admin', params: { section: 'log', account } });

/**
 * Admin panel (#27): a menu of sections, one open at a time as
 * `/admin?section=…`. Reached from Profile, and on the web at `/admin`
 * (ADR-0028); the API allows it only to ADMIN_EMAILS.
 */
export default function AdminScreen() {
  const params = useLocalSearchParams<{ section?: string; account?: string }>();
  const section = adminSectionOf(params.section);
  const account = params.account ?? null;
  const { width } = useWindowDimensions();

  if (fitsAdminSidebar(width)) return <WideAdminPanel section={section ?? 'reports'} account={account} />;
  return section ? <NarrowAdminSection section={section} account={account} /> : <NarrowAdminHome />;
}

interface OpenSection {
  section: AdminSection;
  /** The account whose entries the log shows; null: the whole log. */
  account: string | null;
}

function WideAdminPanel({ section, account }: OpenSection) {
  const labels = useAdminSectionLabels();
  return (
    <View style={styles.wide}>
      {/* The browser has its own back button, and the sidebar stays in view. */}
      {Platform.OS === 'web' ? <Stack.Screen options={{ headerLeft: () => null }} /> : null}
      <AdminSidebar
        current={section}
        onOpen={(next) => {
          if (next !== section) openSection(next);
        }}
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          {labels[section]}
        </Text>
        <SectionContent section={section} account={account} />
      </ScrollView>
    </View>
  );
}

function NarrowAdminHome() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <AdminMenuList onOpen={openSection} />
    </ScrollView>
  );
}

function NarrowAdminSection({ section, account }: OpenSection) {
  const { t } = useLingui();
  const labels = useAdminSectionLabels();
  const openedByUrl = useNavigationState((state) => state.index === 0);
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: labels[section] }} />
      {openedByUrl ? (
        <Button variant="tertiary" label={t`Wszystkie sekcje`} onPress={() => router.replace('/admin')} />
      ) : null}
      <SectionContent section={section} account={account} />
    </ScrollView>
  );
}

function SectionContent({ section, account }: OpenSection) {
  switch (section) {
    case 'reports':
      return <ReportsSection />;
    case 'feedback':
      return <FeedbackSection />;
    case 'blocked':
      return <BlockedAccountsSection onShowInLog={openAccountLog} />;
    case 'premium':
      return <PremiumSection />;
    case 'ad-free':
      return <AdFreeSection />;
    case 'notices':
      return <NoticesSection />;
    case 'ai-usage':
      return <AiUsageSection />;
    case 'log':
      return <AdminLogSection accountId={account} onShowAll={() => openSection('log')} />;
  }
}

const styles = StyleSheet.create((theme) => ({
  wide: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    gap: theme.space(3),
    padding: theme.space(4),
    paddingBottom: theme.space(8),
    // A readable column in a wide browser window (ADR-0028); a phone is narrower anyway.
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  title: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
}));
