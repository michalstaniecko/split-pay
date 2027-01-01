import { useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { TextInput } from '@/components/text-input';
import { useFormatters } from '@/i18n/use-formatters';
import { confirmAction } from '@/lib/confirm';
import { AdminListStatus } from './admin-list-status';
import { adminStyles } from './admin-styles';
import { type AdFreeGrant, adFreeGrantsQuery, isUnknownUserEmail, useAdminActions } from './moderation-query';

/** Ad-free accounts (#135): grant by email, revoke an admin grant. */
export function AdFreeSection() {
  const grants = useQuery(adFreeGrantsQuery());
  const { grantAdFree, revokeAdFree } = useAdminActions();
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
      <AdminListStatus
        query={grants}
        empty={grants.data?.length === 0}
        emptyText={t`Brak kont bez reklam.`}
        errorText={t`Nie udało się wczytać kont bez reklam.`}
      />
      {grants.data?.map((grant) => (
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
      <View style={adminStyles.card}>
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
          <Text style={adminStyles.error}>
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
