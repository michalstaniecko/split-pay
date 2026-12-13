import { useLingui } from '@lingui/react/macro';
import type { ReportReason } from '@split-pay/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Image } from 'expo-image';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { TextInput } from '@/components/text-input';
import {
  type AdFreeGrant,
  type AdminReport,
  adFreeGrantsQuery,
  adminReportsQuery,
  blockedAccountsQuery,
  blockRefusal,
  isUnknownUserEmail,
  useAdminActions,
} from '@/features/moderation/moderation-query';
import { photoCacheKey } from '@/features/photos/member-avatar';
import { useFormatters } from '@/i18n/use-formatters';
import { confirmAction } from '@/lib/confirm';

/**
 * Admin panel (#27): open photo reports (remove the photo, dismiss the
 * report, block the uploader), blocked accounts (unblock) and ad-free
 * accounts (grant by email, revoke an admin grant; #135). Reached from
 * Profile, and on the web at `/admin` (ADR-0028); the API allows it only to
 * ADMIN_EMAILS.
 */
export default function AdminScreen() {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const reports = useQuery(adminReportsQuery());
  const blocked = useQuery(blockedAccountsQuery());
  const adFree = useQuery(adFreeGrantsQuery());
  const actions = useAdminActions();

  if (reports.isPending || blocked.isPending || adFree.isPending) {
    return <ActivityIndicator style={styles.loading} color={theme.colors.primary} />;
  }
  if (reports.isError || blocked.isError || adFree.isError) {
    return (
      <View style={styles.content}>
        <Text style={styles.text}>{t`Nie udało się wczytać panelu administratora.`}</Text>
        <Button
          variant="secondary"
          label={t`Spróbuj ponownie`}
          onPress={() => {
            void reports.refetch();
            void blocked.refetch();
            void adFree.refetch();
          }}
        />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>{t`Otwarte zgłoszenia`}</Text>
      {reports.data.length === 0 ? <Text style={styles.muted}>{t`Brak otwartych zgłoszeń.`}</Text> : null}
      {reports.data.map((report) => (
        <ReportCard key={report.id} report={report} actions={actions} />
      ))}

      <Text style={styles.heading}>{t`Zablokowane konta`}</Text>
      {blocked.data.length === 0 ? <Text style={styles.muted}>{t`Brak zablokowanych kont.`}</Text> : null}
      {blocked.data.map((account) => (
        <View key={account.id} style={styles.card}>
          <Text style={styles.text} selectable>
            {account.email}
          </Text>
          {account.reason ? <Text style={styles.muted}>{account.reason}</Text> : null}
          <Button
            variant="secondary"
            label={t`Odblokuj`}
            loading={actions.unblock.isPending && actions.unblock.variables === account.id}
            onPress={() => actions.unblock.mutate(account.id)}
          />
        </View>
      ))}

      <AdFreeSection grants={adFree.data} grantAdFree={actions.grantAdFree} revokeAdFree={actions.revokeAdFree} />
    </ScrollView>
  );
}

type AdminActions = ReturnType<typeof useAdminActions>;

function AdFreeSection({
  grants,
  grantAdFree,
  revokeAdFree,
}: {
  grants: AdFreeGrant[];
  grantAdFree: AdminActions['grantAdFree'];
  revokeAdFree: AdminActions['revokeAdFree'];
}) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const [email, setEmail] = useState('');
  const submit = () => {
    const trimmed = email.trim();
    if (!trimmed) return;
    grantAdFree.mutate(trimmed, { onSuccess: () => setEmail('') });
  };

  return (
    <>
      <Text style={styles.heading}>{t`Konta bez reklam`}</Text>
      {grants.length === 0 ? <Text style={styles.muted}>{t`Brak kont bez reklam.`}</Text> : null}
      {grants.map((grant) => (
        <AdFreeCard
          key={`${grant.id}:${grant.source}`}
          grant={grant}
          revoking={revokeAdFree.isPending && revokeAdFree.variables === grant.id}
          onRevoke={async () => {
            const confirmed = await confirmAction({
              title: t`Usunąć brak reklam dla ${grant.email}?`,
              confirmLabel: t`Potwierdź`,
              cancelLabel: t`Anuluj`,
            });
            if (confirmed) revokeAdFree.mutate(grant.id);
          }}
        />
      ))}
      <View style={styles.card}>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (grantAdFree.isError) grantAdFree.reset();
          }}
          onSubmitEditing={submit}
          placeholder={t`Adres e-mail`}
          placeholderTextColor={theme.colors.textMuted}
          accessibilityLabel={t`Adres e-mail`}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          inputMode="email"
          returnKeyType="done"
        />
        {grantAdFree.isError ? (
          <Text style={styles.error}>
            {isUnknownUserEmail(grantAdFree.error)
              ? t`Nie znaleziono konta o tym adresie.`
              : t`Nie udało się dodać konta. Spróbuj ponownie.`}
          </Text>
        ) : null}
        <Button label={t`Dodaj`} loading={grantAdFree.isPending} disabled={!email.trim()} onPress={submit} />
      </View>
    </>
  );
}

function AdFreeCard({
  grant,
  revoking,
  onRevoke,
}: {
  grant: AdFreeGrant;
  revoking: boolean;
  onRevoke: () => void | Promise<void>;
}) {
  const { t } = useLingui();
  const format = useFormatters();
  const source = grant.source === 'admin' ? t`admin` : t`zakup`;
  const grantedAt = format.day(grant.grantedAt);
  const expiry = grant.expiresAt ? t`do ${format.day(grant.expiresAt)}` : t`bezterminowo`;

  return (
    <View style={styles.card}>
      <Text style={styles.text} selectable>
        {grant.email}
      </Text>
      <Text style={styles.muted}>
        {source} · {expiry}
        {grant.active ? '' : ` · ${t`wygasło`}`}
      </Text>
      <Text style={styles.muted} selectable>
        {t`Przyznane przez: ${grant.grantedBy} · ${grantedAt}`}
      </Text>
      {grant.source === 'admin' ? (
        <Button variant="secondary" label={t`Usuń`} loading={revoking} onPress={() => void onRevoke()} />
      ) : null}
    </View>
  );
}

function ReportCard({ report, actions }: { report: AdminReport; actions: ReturnType<typeof useAdminActions> }) {
  const { t } = useLingui();
  const format = useFormatters();
  const reasons: Record<ReportReason, string> = {
    illegal: t`Treści nielegalne`,
    sexual: t`Nagość lub treści seksualne`,
    violence: t`Przemoc lub drastyczne treści`,
    harassment: t`Nękanie lub mowa nienawiści`,
    privacy: t`Narusza czyjąś prywatność`,
    spam: t`Spam`,
    other: t`Inny powód`,
  };
  const photo = report.photo;
  const account = report.reportedUser;
  const kind = photo?.kind === 'avatar' ? t`Zdjęcie profilowe` : t`Zdjęcie paragonu`;
  // One `block` mutation serves every card: show its error only on the card it was for.
  const blockFailed = actions.block.isError && account !== null && actions.block.variables?.userId === account.id;
  const blockError = () => {
    switch (blockRefusal(actions.block.error)) {
      case 'admin':
        return t`To konto administratora — administratorów nie można blokować.`;
      case 'self':
        return t`Nie możesz zablokować własnego konta.`;
      default:
        return t`Nie udało się zablokować konta. Spróbuj ponownie.`;
    }
  };

  // `confirmAction`, not `Alert.alert`: the panel also runs in a browser (ADR-0028).
  const confirm = async (title: string, onConfirm: () => void) => {
    if (await confirmAction({ title, confirmLabel: t`Potwierdź`, cancelLabel: t`Anuluj` })) onConfirm();
  };

  return (
    <View style={styles.card}>
      {photo?.url ? (
        <Image
          source={{ uri: photo.url, cacheKey: photoCacheKey(photo.url) }}
          style={styles.photo}
          contentFit="contain"
          accessibilityLabel={kind}
        />
      ) : (
        <Text style={styles.muted}>{t`Zdjęcie zostało już usunięte.`}</Text>
      )}
      <Text style={styles.title}>{reasons[report.reason]}</Text>
      {report.details ? <Text style={styles.text}>{report.details}</Text> : null}
      <Text style={styles.muted}>
        {kind} · {format.date(report.createdAt.slice(0, 10))}
      </Text>
      <Text style={styles.muted} selectable>
        {t`Zgłoszenie od: ${report.reporter?.email ?? '—'}`}
      </Text>
      <Text style={styles.muted} selectable>
        {t`Zdjęcie dodano: ${account?.email ?? '—'}`}
        {account?.blocked ? ` · ${t`konto zablokowane`}` : ''}
      </Text>
      {photo ? (
        <Button
          label={t`Usuń zdjęcie`}
          loading={actions.removePhoto.isPending && actions.removePhoto.variables === photo.id}
          onPress={() => void confirm(t`Usunąć zdjęcie?`, () => actions.removePhoto.mutate(photo.id))}
        />
      ) : null}
      <Button
        variant="secondary"
        label={t`Odrzuć zgłoszenie`}
        loading={actions.dismissReport.isPending && actions.dismissReport.variables === report.id}
        onPress={() => actions.dismissReport.mutate(report.id)}
      />
      {account && !account.blocked ? (
        <Button
          variant="secondary"
          label={t`Zablokuj konto`}
          loading={actions.block.isPending && actions.block.variables?.userId === account.id}
          onPress={() =>
            void confirm(t`Zablokować konto ${account.email}?`, () =>
              actions.block.mutate({ userId: account.id, reason: reasons[report.reason] }),
            )
          }
        />
      ) : null}
      {blockFailed ? <Text style={styles.error}>{blockError()}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  loading: {
    flex: 1,
    padding: theme.space(6),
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
  heading: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.textMuted,
  },
  card: {
    gap: theme.space(2),
    padding: theme.space(3),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  photo: {
    height: 200,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background,
  },
  title: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  text: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  muted: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: theme.space(3),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
    color: theme.colors.text,
    fontSize: theme.font.sizeMd,
  },
}));
