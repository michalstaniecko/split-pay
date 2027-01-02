import { useLingui } from '@lingui/react/macro';
import { type FiledReportReason, memberName, NOT_A_RECEIPT, REDACTED_TEXT } from '@split-pay/shared';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Text, View } from 'react-native';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { photoCacheKey } from '@/features/photos/member-avatar';
import { useLocale } from '@/i18n/locale-provider';
import { useFormatters } from '@/i18n/use-formatters';
import { confirmAction } from '@/lib/confirm';
import { AdminListStatus } from './admin-list-status';
import { adminStyles } from './admin-styles';
import { type AdminReport, adminReportsQuery, blockRefusal, useAdminActions } from './moderation-query';

/**
 * expo-image is not a `react-native` component, so on the web it can't read a
 * Unistyles style (the values are hidden, applied as a class): the preview
 * rendered 0 px high (#213). `withUnistyles` applies the class for it.
 */
const ReportPhoto = withUnistyles(Image);

/** Open reports of photos, entries, members and groups (#27, #220), also those the receipt check filed (ADR-0038): remove the content, dismiss the report or block the user. */
export function ReportsSection() {
  const { t } = useLingui();
  const reports = useQuery(adminReportsQuery());
  const actions = useAdminActions();
  return (
    <>
      <AdminListStatus
        query={reports}
        empty={reports.data?.length === 0}
        emptyText={t`Brak otwartych zgłoszeń.`}
        errorText={t`Nie udało się wczytać zgłoszeń.`}
      />
      {reports.data?.map((report) => (
        <ReportCard key={report.id} report={report} actions={actions} />
      ))}
    </>
  );
}

function ReportCard({ report, actions }: { report: AdminReport; actions: ReturnType<typeof useAdminActions> }) {
  const { t } = useLingui();
  const format = useFormatters();
  const { locale } = useLocale();
  const reasons: Record<FiledReportReason, string> = {
    illegal: t`Treści nielegalne`,
    sexual: t`Nagość lub treści seksualne`,
    violence: t`Przemoc lub drastyczne treści`,
    harassment: t`Nękanie lub mowa nienawiści`,
    privacy: t`Narusza czyjąś prywatność`,
    spam: t`Spam`,
    other: t`Inny powód`,
    not_receipt: t`To chyba nie jest paragon`,
  };
  const target = report.target;
  const filedByCheck = report.reason === NOT_A_RECEIPT;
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
            <Text style={adminStyles.muted}>{t`Zdjęcie zostało już usunięte.`}</Text>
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
    <View style={adminStyles.card}>
      {view.content}
      <Text style={adminStyles.title}>{reasons[report.reason]}</Text>
      {report.details ? <Text style={adminStyles.text}>{report.details}</Text> : null}
      <Text style={adminStyles.muted}>
        {view.kind} · {format.date(report.createdAt.slice(0, 10))}
      </Text>
      {groupId ? (
        <Text style={adminStyles.muted} selectable>
          {t`Grupa: ${groupId}`}
        </Text>
      ) : null}
      <Text style={adminStyles.muted} selectable>
        {filedByCheck ? t`Zgłoszenie automatyczne (AI)` : t`Zgłoszenie od: ${report.reporter?.email ?? '—'}`}
      </Text>
      <Text style={adminStyles.muted} selectable>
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
      {removeFailed ? <Text style={adminStyles.error}>{t`Nie udało się. Spróbuj ponownie.`}</Text> : null}
      <Button
        variant="secondary"
        label={filedByCheck ? t`Zdjęcie jest w porządku` : t`Odrzuć zgłoszenie`}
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
      {blockFailed ? <Text style={adminStyles.error}>{blockError()}</Text> : null}
    </View>
  );
}

/** A reported text (as reported, #220) and what the target shows now. */
function ReportedText({ reported, now }: { reported: string; now: string }) {
  return (
    <>
      <Text style={adminStyles.text} selectable>
        {reported}
      </Text>
      <Text style={adminStyles.muted} selectable>
        {now}
      </Text>
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  photo: {
    height: 200,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background,
  },
}));
