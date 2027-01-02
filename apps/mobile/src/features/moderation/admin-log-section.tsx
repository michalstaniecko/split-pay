import { useLingui } from '@lingui/react/macro';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Text, View } from 'react-native';
import { Button } from '@/components/button';
import { useFormatters } from '@/i18n/use-formatters';
import { AdminListStatus } from './admin-list-status';
import { adminLogDetails, adminLogTargetEmail } from './admin-log';
import { adminStyles } from './admin-styles';
import { type AdminLogEntry, adminLogQuery, blockedAccountsQuery } from './moderation-query';

/** The admin action log (#185, ADR-0030): newest first, older entries on demand. */
export function AdminLogSection({
  accountId,
  onShowAll,
}: {
  /** Only this account's entries; null: every entry. */
  accountId: string | null;
  onShowAll: () => void;
}) {
  const { t } = useLingui();
  const log = useInfiniteQuery(adminLogQuery(accountId));
  const entries = log.data?.pages.flatMap((page) => page.actions) ?? [];

  return (
    <>
      {accountId ? <AccountFilter accountId={accountId} onShowAll={onShowAll} /> : null}
      <AdminListStatus
        query={log}
        empty={log.isSuccess && entries.length === 0}
        emptyText={t`Dziennik jest pusty.`}
        errorText={t`Nie udało się wczytać dziennika.`}
      />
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

/** Names the account by email while it is blocked; the URL carries only its id. */
function AccountFilter({ accountId, onShowAll }: { accountId: string; onShowAll: () => void }) {
  const { t } = useLingui();
  const blocked = useQuery(blockedAccountsQuery());
  const account = blocked.data?.find(({ id }) => id === accountId)?.email ?? accountId;
  return (
    <View style={adminStyles.card}>
      <Text style={adminStyles.muted} selectable>
        {t`Dziennik konta: ${account}`}
      </Text>
      <Button variant="tertiary" label={t`Pokaż cały dziennik`} onPress={onShowAll} />
    </View>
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
  const details = adminLogDetails(entry);
  const premiumLabels = {
    'entitlement.grant': t`Przyznanie Premium`,
    'entitlement.revoke': t`Odebranie Premium`,
  };
  const label =
    'entitlement' in details && details.entitlement === 'premium'
      ? premiumLabels[details.action]
      : ((labels as Record<string, string | undefined>)[entry.action] ?? entry.action);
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
    <View style={adminStyles.card}>
      <Text style={adminStyles.title}>{label}</Text>
      <Text style={adminStyles.text} selectable>
        {target}
      </Text>
      {lines.map((line) => (
        <Text key={line} style={adminStyles.text}>
          {line}
        </Text>
      ))}
      <Text style={adminStyles.muted} selectable>
        {format.dateTime(entry.createdAt)} · {entry.adminEmail}
      </Text>
      <Text style={adminStyles.muted} selectable>
        {entry.targetId}
      </Text>
    </View>
  );
}
