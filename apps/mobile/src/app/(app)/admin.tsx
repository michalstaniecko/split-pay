import { useLingui } from '@lingui/react/macro';
import { memberName, REDACTED_TEXT, type ReportReason } from '@split-pay/shared';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Image } from 'expo-image';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { StyleSheet, useUnistyles, withUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { TextInput } from '@/components/text-input';
import { FeedbackSection } from '@/features/feedback/feedback-section';
import { adminLogDetails, adminLogTargetEmail } from '@/features/moderation/admin-log';
import {
  type AdFreeGrant,
  type AdminLogEntry,
  type AdminReport,
  adFreeGrantsQuery,
  adminLogQuery,
  adminReportsQuery,
  blockedAccountsQuery,
  blockRefusal,
  isUnknownUserEmail,
  useAdminActions,
} from '@/features/moderation/moderation-query';
import { AiUsageSection } from '@/features/moderation/ai-usage-section';
import { NoticesSection } from '@/features/moderation/notices-section';
import { photoCacheKey } from '@/features/photos/member-avatar';
import { useLocale } from '@/i18n/locale-provider';
import { useFormatters } from '@/i18n/use-formatters';
import { confirmAction } from '@/lib/confirm';

/**
 * expo-image is not a `react-native` component, so on the web it can't read a
 * Unistyles style (the values are hidden, applied as a class): the preview
 * rendered 0 px high (#213). `withUnistyles` applies the class for it.
 */
const ReportPhoto = withUnistyles(Image);

/**
 * Admin panel (#27): open reports of photos, entries, members and groups
 * (remove the photo or redact the text, #220; dismiss the report, block the
 * reported user), users' feedback (send it to GitHub Issues or dismiss it), blocked accounts (unblock), ad-free
 * accounts (grant by email, revoke an admin grant; #135), in-app notices (#240) and the admin action
 * log (#185), all of it or one blocked account's entries. Reached from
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
  /** The account whose entries the log shows; null: the whole log. */
  const [logTarget, setLogTarget] = useState<{ id: string; email: string } | null>(null);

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

      <FeedbackSection />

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
          <Button
            variant="tertiary"
            label={t`Pokaż w dzienniku`}
            onPress={() => setLogTarget({ id: account.id, email: account.email })}
          />
        </View>
      ))}

      <AdFreeSection grants={adFree.data} grantAdFree={actions.grantAdFree} revokeAdFree={actions.revokeAdFree} />

      <NoticesSection />

      <AiUsageSection />

      <AdminLogSection target={logTarget} onShowAll={() => setLogTarget(null)} />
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
        <Button variant="destructive" label={t`Usuń`} loading={revoking} onPress={() => void onRevoke()} />
      ) : null}
    </View>
  );
}

/** The admin action log (#185, ADR-0030): newest first, older entries on demand. */
function AdminLogSection({
  target,
  onShowAll,
}: {
  /** Only this account's entries; null: every entry. */
  target: { id: string; email: string } | null;
  onShowAll: () => void;
}) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const log = useInfiniteQuery(adminLogQuery(target?.id ?? null));
  const entries = log.data?.pages.flatMap((page) => page.actions) ?? [];

  return (
    <>
      <Text style={styles.heading}>{t`Dziennik działań administratorów`}</Text>
      {target ? (
        <View style={styles.card}>
          <Text style={styles.muted} selectable>
            {t`Dziennik konta: ${target.email}`}
          </Text>
          <Button variant="tertiary" label={t`Pokaż cały dziennik`} onPress={onShowAll} />
        </View>
      ) : null}
      {log.isPending ? <ActivityIndicator color={theme.colors.primary} /> : null}
      {log.isError ? (
        <View style={styles.card}>
          <Text style={styles.error}>{t`Nie udało się wczytać dziennika.`}</Text>
          <Button variant="secondary" label={t`Spróbuj ponownie`} onPress={() => void log.refetch()} />
        </View>
      ) : null}
      {log.isSuccess && entries.length === 0 ? <Text style={styles.muted}>{t`Dziennik jest pusty.`}</Text> : null}
      {entries.map((entry) => (
        <AdminLogCard key={entry.id} entry={entry} />
      ))}
      {log.hasNextPage ? (
        <Button
          variant="secondary"
          label={t`Wczytaj starsze`}
          loading={log.isFetchingNextPage}
          onPress={() => void log.fetchNextPage()}
        />
      ) : null}
    </>
  );
}

function AdminLogCard({ entry }: { entry: AdminLogEntry }) {
  const { t } = useLingui();
  const format = useFormatters();
  const labels: Record<AdminLogEntry['action'], string> = {
    'photo.delete': t`Usunięcie zdjęcia`,
    'report.dismiss': t`Odrzucenie zgłoszenia`,
    'user.block': t`Zablokowanie konta`,
    'user.unblock': t`Odblokowanie konta`,
    'entitlement.grant': t`Przyznanie braku reklam`,
    'entitlement.revoke': t`Usunięcie braku reklam`,
    'entry.redact': t`Ukrycie tytułu wpisu`,
    'member.redact': t`Ukrycie imienia osoby`,
    'group.redact': t`Ukrycie nazwy grupy`,
    'notice.create': t`Dodanie powiadomienia w aplikacji`,
    'notice.update': t`Zmiana powiadomienia w aplikacji`,
    'notice.end': t`Zakończenie powiadomienia w aplikacji`,
    'feedback.send': t`Wysłanie opinii do GitHub`,
    'feedback.dismiss': t`Odrzucenie opinii`,
  };
  const label = (labels as Record<string, string | undefined>)[entry.action] ?? entry.action;
  const details = adminLogDetails(entry);
  const email = adminLogTargetEmail(entry);
  const target = (() => {
    switch (details.action) {
      case 'photo.delete':
        return details.photoKind === 'avatar' ? t`Zdjęcie profilowe` : t`Zdjęcie paragonu`;
      case 'report.dismiss':
        return t`Zgłoszenie`;
      case 'notice':
        return details.title ?? '—';
      case 'feedback.send':
        return details.issueUrl ?? '—';
      case 'feedback.dismiss':
        return t`Opinia`;
      case 'unknown':
        return email ?? '—';
      default:
        // A user action: the account, or its email kept by the log once the account is gone.
        return email ?? t`Usunięte konto`;
    }
  })();
  const lines = ((): string[] => {
    switch (details.action) {
      case 'photo.delete':
        return [t`Zamknięte zgłoszenia: ${details.closedReports}`];
      case 'user.block':
        return details.reason ? [t`Powód: ${details.reason}`] : [];
      case 'user.unblock': {
        const block = details.removedBlock;
        if (!block) return [t`Konto nie było zablokowane.`];
        const by = block.blockedBy ?? '—';
        const at = block.blockedAt ? format.dateTime(block.blockedAt) : '—';
        return [t`Usunięta blokada: ${by} · ${at}`, ...(block.reason ? [t`Powód: ${block.reason}`] : [])];
      }
      case 'entitlement.grant':
        return [details.expiresAt ? t`do ${format.day(details.expiresAt)}` : t`bezterminowo`];
      case 'entitlement.revoke': {
        const grant = details.removedGrant;
        if (!grant) return [t`Nie było przyznania przez administratora.`];
        const by = grant.grantedBy ?? '—';
        const at = grant.grantedAt ? format.dateTime(grant.grantedAt) : '—';
        const expiry = grant.expiresAt ? t`do ${format.day(grant.expiresAt)}` : t`bezterminowo`;
        return [t`Usunięte przyznanie: ${by} · ${at} · ${expiry}`];
      }
      default:
        return [];
    }
  })();

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{label}</Text>
      <Text style={styles.text} selectable>
        {target}
      </Text>
      {lines.map((line) => (
        <Text key={line} style={styles.text}>
          {line}
        </Text>
      ))}
      <Text style={styles.muted} selectable>
        {format.dateTime(entry.createdAt)} · {entry.adminEmail}
      </Text>
      <Text style={styles.muted} selectable>
        {entry.targetId}
      </Text>
    </View>
  );
}

function ReportCard({ report, actions }: { report: AdminReport; actions: ReturnType<typeof useAdminActions> }) {
  const { t } = useLingui();
  const format = useFormatters();
  const { locale } = useLocale();
  const reasons: Record<ReportReason, string> = {
    illegal: t`Treści nielegalne`,
    sexual: t`Nagość lub treści seksualne`,
    violence: t`Przemoc lub drastyczne treści`,
    harassment: t`Nękanie lub mowa nienawiści`,
    privacy: t`Narusza czyjąś prywatność`,
    spam: t`Spam`,
    other: t`Inny powód`,
  };
  const target = report.target;
  const account = report.reportedUser;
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
  const confirm = async (title: string, onConfirm: () => void, message?: string) => {
    if (await confirmAction({ title, message, confirmLabel: t`Potwierdź`, cancelLabel: t`Anuluj` })) onConfirm();
  };
  const irreversible = t`Tekst zniknie też z historii zmian grupy. Tego nie da się cofnąć.`;
  const name = (displayName: string | null) => memberName({ displayName }, locale);
  const email = account?.email ?? '—';

  /** What the card shows and offers per target kind (#220): the reported text, what is there now, the removal. */
  const view = (() => {
    switch (target.kind) {
      case 'photo': {
        const kind = target.photoKind === 'avatar' ? t`Zdjęcie profilowe` : t`Zdjęcie paragonu`;
        const photo = target.current;
        return {
          kind,
          author: t`Zdjęcie dodano: ${account?.email ?? '—'}`,
          content: photo?.url ? (
            <ReportPhoto
              source={{ uri: photo.url, cacheKey: photoCacheKey(photo.url) }}
              style={styles.photo}
              contentFit="contain"
              accessibilityLabel={kind}
            />
          ) : photo ? null : (
            <Text style={styles.muted}>{t`Zdjęcie zostało już usunięte.`}</Text>
          ),
          remove: photo
            ? {
                label: t`Usuń zdjęcie`,
                mutation: actions.removePhoto,
                run: () => void confirm(t`Usunąć zdjęcie?`, () => actions.removePhoto.mutate(target.id)),
              }
            : null,
        };
      }
      case 'entry': {
        const entry = target.current;
        const reported = target.snapshot?.title ?? REDACTED_TEXT;
        const currentTitle = entry?.title ?? REDACTED_TEXT;
        return {
          kind: t`Wpis`,
          author: t`Autor wpisu: ${email}`,
          content: (
            <ReportedText
              reported={t`Zgłoszony tytuł: ${reported}`}
              now={
                !entry
                  ? t`Wpis został usunięty na stałe.`
                  : entry.deleted
                    ? t`Wpis jest usunięty w grupie (można go przywrócić).`
                    : t`Tytuł teraz: ${currentTitle}`
              }
            />
          ),
          // A settlement has no title (400 `nothing_to_redact`).
          remove:
            entry && entry.entryKind !== 'settlement'
              ? {
                  label: t`Ukryj tytuł wpisu`,
                  mutation: actions.redactEntry,
                  run: () =>
                    void confirm(t`Ukryć tytuł wpisu?`, () => actions.redactEntry.mutate(target.id), irreversible),
                }
              : null,
        };
      }
      case 'member': {
        const member = target.current;
        const reported = name(target.snapshot?.displayName ?? null);
        const currentName = member ? name(member.displayName) : '';
        return {
          kind: t`Osoba`,
          author: account ? t`Konto osoby: ${email}` : t`Osoba bez konta`,
          content: (
            <ReportedText
              reported={t`Zgłoszone imię: ${reported}`}
              now={member ? t`Imię teraz: ${currentName}` : t`Tej osoby nie ma już w grupie.`}
            />
          ),
          remove:
            member && member.displayName !== null
              ? {
                  label: t`Ukryj imię osoby`,
                  mutation: actions.redactMember,
                  run: () =>
                    void confirm(t`Ukryć imię osoby?`, () => actions.redactMember.mutate(target.id), irreversible),
                }
              : null,
        };
      }
      case 'group': {
        const group = target.current;
        const reported = target.snapshot ? `${target.snapshot.emoji} ${target.snapshot.name}` : '—';
        const currentName = group ? `${group.emoji} ${group.name}` : '';
        return {
          kind: t`Grupa`,
          author: t`Konto właściciela grupy: ${email}`,
          content: (
            <ReportedText
              reported={t`Zgłoszona nazwa: ${reported}`}
              now={group ? t`Nazwa teraz: ${currentName}` : t`Grupa została usunięta.`}
            />
          ),
          remove: group
            ? {
                label: t`Ukryj nazwę grupy`,
                mutation: actions.redactGroup,
                run: () =>
                  void confirm(t`Ukryć nazwę i emoji grupy?`, () => actions.redactGroup.mutate(target.id), irreversible),
              }
            : null,
        };
      }
    }
  })();
  const { remove } = view;
  const { groupId } = target;
  const removeFailed = remove !== null && remove.mutation.isError && remove.mutation.variables === target.id;

  return (
    <View style={styles.card}>
      {view.content}
      <Text style={styles.title}>{reasons[report.reason]}</Text>
      {report.details ? <Text style={styles.text}>{report.details}</Text> : null}
      <Text style={styles.muted}>
        {view.kind} · {format.date(report.createdAt.slice(0, 10))}
      </Text>
      {groupId ? (
        <Text style={styles.muted} selectable>
          {t`Grupa: ${groupId}`}
        </Text>
      ) : null}
      <Text style={styles.muted} selectable>
        {t`Zgłoszenie od: ${report.reporter?.email ?? '—'}`}
      </Text>
      <Text style={styles.muted} selectable>
        {view.author}
        {account?.blocked ? ` · ${t`konto zablokowane`}` : ''}
      </Text>
      {remove ? (
        <Button
          label={remove.label}
          loading={remove.mutation.isPending && remove.mutation.variables === target.id}
          onPress={remove.run}
        />
      ) : null}
      {removeFailed ? <Text style={styles.error}>{t`Nie udało się. Spróbuj ponownie.`}</Text> : null}
      <Button
        variant="secondary"
        label={t`Odrzuć zgłoszenie`}
        loading={actions.dismissReport.isPending && actions.dismissReport.variables === report.id}
        onPress={() => actions.dismissReport.mutate(report.id)}
      />
      {account && !account.blocked ? (
        <Button
          variant="destructive"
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

/** A reported text (as reported, #220) and what the target shows now. */
function ReportedText({ reported, now }: { reported: string; now: string }) {
  return (
    <>
      <Text style={styles.text} selectable>
        {reported}
      </Text>
      <Text style={styles.muted} selectable>
        {now}
      </Text>
    </>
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
