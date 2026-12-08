import { Trans, useLingui } from '@lingui/react/macro';
import { openURL } from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { AppLogo } from '@/components/app-logo';
import { Button } from '@/components/button';
import { TextInput } from '@/components/text-input';
import { cleanOtp, isOtpComplete, OTP_LENGTH, parseEmail } from '@/features/auth/sign-in-input';
import { useWithoutAccount, withoutAccount } from '@/features/auth/without-account';
import { legalPageUrl } from '@/features/legal/legal-pages';
import { authClient } from '@/lib/auth-client';

type Step = { name: 'email' } | { name: 'code'; email: string };

/**
 * Email one-time code sign-in: email → code. A first sign-in creates the
 * account. On success the session changes and the root layout shows the app.
 * On native, "Kontynuuj bez konta" leads to the inbox with local groups
 * instead (ADR-0021). Opened by a group link (`reason=join`), it says why;
 * the join screen follows the sign-in (`usePendingJoin`).
 */
export default function SignInScreen() {
  const { t, i18n } = useLingui();
  const { theme } = useUnistyles();
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const [step, setStep] = useState<Step>({ name: 'email' });
  const [emailInput, setEmailInput] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const chosenWithoutAccount = useWithoutAccount();
  const [leaving, setLeaving] = useState(false);
  // Once the root layout lets a signed-out person into the app, go to the inbox.
  useEffect(() => {
    if (leaving && chosenWithoutAccount) router.replace('/');
  }, [leaving, chosenWithoutAccount]);
  const continueWithoutAccount = () => {
    withoutAccount.choose();
    setLeaving(true);
  };

  const sendCode = async (email: string) => {
    setBusy(true);
    setError(null);
    // The API writes the email in the app's language (pl/en, anything else → English).
    const { error: sendError } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: 'sign-in',
      fetchOptions: { headers: { 'accept-language': i18n.locale } },
    });
    setBusy(false);
    if (sendError) {
      setError(t`Nie udało się wysłać kodu. Spróbuj ponownie.`);
      return;
    }
    setOtp('');
    setStep({ name: 'code', email });
  };

  const submitEmail = () => {
    const email = parseEmail(emailInput);
    if (!email) {
      setError(t`Podaj poprawny adres e-mail.`);
      return;
    }
    void sendCode(email);
  };

  const submitCode = async (email: string, code: string) => {
    if (!isOtpComplete(code)) return;
    setBusy(true);
    setError(null);
    const { error: signInError } = await authClient.signIn.emailOtp({ email, otp: code });
    setBusy(false);
    // A blocked account signs in too; the root layout then shows only "Konto zablokowane" (#48).
    if (signInError) setError(t`Nieprawidłowy lub wygasły kod.`);
  };

  const codeSentHint = (email: string) => t`Wpisz kod wysłany na ${email}.`;

  const changeOtp = (input: string) => {
    const code = cleanOtp(input);
    setOtp(code);
    if (step.name === 'code' && isOtpComplete(code)) void submitCode(step.email, code);
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Scrolls so the logo and form stay reachable on small screens with the keyboard open. */}
      <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Symbol and name first: a signed-out start lands here, so say which app this is. */}
        <View style={styles.brand}>
          <AppLogo />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {t`Zaloguj się`}
        </Text>
        {reason === 'join' ? <Text style={styles.hint}>{t`Zaloguj się, by dołączyć do grupy.`}</Text> : null}

        {step.name === 'email' ? (
          <>
            <Text style={styles.hint}>{t`Wyślemy Ci jednorazowy kod na e-mail. Bez haseł.`}</Text>
            <TextInput
              style={styles.input}
              value={emailInput}
              onChangeText={setEmailInput}
              onSubmitEditing={submitEmail}
              placeholder={t`Adres e-mail`}
              placeholderTextColor={theme.colors.textMuted}
              accessibilityLabel={t`Adres e-mail`}
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="send"
              autoFocus
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button label={t`Wyślij kod`} onPress={submitEmail} loading={busy} />
            {Platform.OS !== 'web' ? (
              <Button
                variant="secondary"
                label={t`Kontynuuj bez konta`}
                onPress={continueWithoutAccount}
                disabled={busy}
              />
            ) : null}
          </>
        ) : (
          <>
            <Text style={styles.hint}>{codeSentHint(step.email)}</Text>
            <TextInput
              style={[styles.input, styles.code]}
              value={otp}
              onChangeText={changeOtp}
              placeholder={'0'.repeat(OTP_LENGTH)}
              placeholderTextColor={theme.colors.textMuted}
              accessibilityLabel={t`Kod jednorazowy`}
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              keyboardType="number-pad"
              maxLength={OTP_LENGTH}
              autoFocus
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button
              label={t`Zaloguj`}
              onPress={() => void submitCode(step.email, otp)}
              disabled={!isOtpComplete(otp)}
              loading={busy}
            />
            <Button
              variant="secondary"
              label={t`Wyślij kod ponownie`}
              onPress={() => void sendCode(step.email)}
              disabled={busy}
            />
            <Button
              variant="secondary"
              label={t`Zmień adres e-mail`}
              onPress={() => {
                setError(null);
                setStep({ name: 'email' });
              }}
              disabled={busy}
            />
          </>
        )}

        <Text style={styles.legal}>
          <Trans>
            Kontynuując, akceptujesz{' '}
            <Text
              style={styles.legalLink}
              accessibilityRole="link"
              onPress={() => void openURL(legalPageUrl('terms', i18n.locale))}
            >
              Regulamin
            </Text>{' '}
            i{' '}
            <Text
              style={styles.legalLink}
              accessibilityRole="link"
              onPress={() => void openURL(legalPageUrl('privacy', i18n.locale))}
            >
              Politykę prywatności
            </Text>
            .
          </Trans>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: theme.space(3),
    paddingTop: rt.insets.top,
    paddingHorizontal: theme.space(6),
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  brand: {
    // Above the lockup's clear space (0.45 x its cap height, ~7 px at 40 px tall).
    marginBottom: theme.space(4),
  },
  title: {
    fontSize: theme.font.sizeXl,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  hint: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.textMuted,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: theme.space(4),
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    color: theme.colors.text,
    fontSize: theme.font.sizeMd,
  },
  code: {
    fontSize: theme.font.sizeLg,
    letterSpacing: 8,
    textAlign: 'center',
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
  legal: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
  legalLink: {
    color: theme.colors.primary,
    textDecorationLine: 'underline',
  },
}));
