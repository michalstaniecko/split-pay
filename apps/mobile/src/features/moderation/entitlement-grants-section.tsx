import { useLingui } from '@lingui/react/macro';
import { useMutation, type UseMutationResult, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { TextInput } from '@/components/text-input';
import { useFormatters } from '@/i18n/use-formatters';
import { confirmAction } from '@/lib/confirm';
import { AdminListStatus } from './admin-list-status';
import { adminStyles } from './admin-styles';
import {
  adFreeGrantsQuery,
  adFreeMutations,
  type EntitlementGrantRow,
  isUnknownUserEmail,
  premiumGrantMutations,
  premiumGrantsQuery,
} from './moderation-query';

interface GrantsSectionProps {
  grants: Pick<UseQueryResult<EntitlementGrantRow[]>, 'data' | 'isPending' | 'isError' | 'refetch'>;
  grant: UseMutationResult<unknown, Error, string>;
  revoke: UseMutationResult<unknown, Error, string>;
  emptyText: string;
  errorText: string;
  revokeTitle: (email: string) => string;
}

/** Ad-free accounts (#135). */
export function AdFreeSection() {
  const { t } = useLingui();
  const mutations = adFreeMutations(useQueryClient());
  return (
    <EntitlementGrantsSection
      grants={useQuery(adFreeGrantsQuery())}
      grant={useMutation(mutations.grant)}
      revoke={useMutation(mutations.revoke)}
      emptyText={t`Brak kont bez reklam.`}
      errorText={t`Nie udało się wczytać kont bez reklam.`}
      revokeTitle={(email) => t`Usunąć brak reklam dla ${email}?`}
    />
  );
}

/** Accounts with premium access (ADR-0037), bought or granted. */
export function PremiumSection() {
  const { t } = useLingui();
  const mutations = premiumGrantMutations(useQueryClient());
  return (
    <EntitlementGrantsSection
      grants={useQuery(premiumGrantsQuery())}
      grant={useMutation(mutations.grant)}
      revoke={useMutation(mutations.revoke)}
      emptyText={t`Brak kont z Premium.`}
      errorText={t`Nie udało się wczytać kont z Premium.`}
      revokeTitle={(email) => t`Odebrać Premium kontu ${email}?`}
    />
  );
}

/** Grants an entitlement by email and takes an admin grant back; purchases are only shown. */
function EntitlementGrantsSection({ grants, grant, revoke, emptyText, errorText, revokeTitle }: GrantsSectionProps) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  const [email, setEmail] = useState('');
  const submit = () => {
    const trimmed = email.trim();
    if (!trimmed) return;
    grant.mutate(trimmed, { onSuccess: () => setEmail('') });
  };

  return (
    <>
      <AdminListStatus
        query={grants}
        empty={grants.data?.length === 0}
        emptyText={emptyText}
        errorText={errorText}
      />
      {grants.data?.map((row) => (
        <GrantCard
          key={`${row.id}:${row.source}`}
          grant={row}
          revoking={revoke.isPending && revoke.variables === row.id}
          onRevoke={async () => {
            const confirmed = await confirmAction({
              title: revokeTitle(row.email),
              confirmLabel: t`Potwierdź`,
              cancelLabel: t`Anuluj`,
            });
            if (confirmed) revoke.mutate(row.id);
          }}
        />
      ))}
      <View style={adminStyles.card}>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (grant.isError) grant.reset();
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
        {grant.isError ? (
          <Text style={adminStyles.error}>
            {isUnknownUserEmail(grant.error)
              ? t`Nie znaleziono konta o tym adresie.`
              : t`Nie udało się dodać konta. Spróbuj ponownie.`}
          </Text>
        ) : null}
        <Button label={t`Dodaj`} loading={grant.isPending} disabled={!email.trim()} onPress={submit} />
      </View>
    </>
  );
}

function GrantCard({
  grant,
  revoking,
  onRevoke,
}: {
  grant: EntitlementGrantRow;
  revoking: boolean;
  onRevoke: () => void | Promise<void>;
}) {
  const { t } = useLingui();
  const format = useFormatters();
  const source = grant.source === 'admin' ? t`admin` : t`zakup`;
  const grantedAt = format.day(grant.grantedAt);
  const expiry = grant.expiresAt ? t`do ${format.day(grant.expiresAt)}` : t`bezterminowo`;

  return (
    <View style={adminStyles.card}>
      <Text style={adminStyles.text} selectable>
        {grant.email}
      </Text>
      <Text style={adminStyles.muted}>
        {source} · {expiry}
        {grant.active ? '' : ` · ${t`wygasło`}`}
      </Text>
      <Text style={adminStyles.muted} selectable>
        {t`Przyznane przez: ${grant.grantedBy} · ${grantedAt}`}
      </Text>
      {grant.source === 'admin' ? (
        <Button variant="destructive" label={t`Usuń`} loading={revoking} onPress={() => void onRevoke()} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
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
