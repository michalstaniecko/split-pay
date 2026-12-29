import { useLingui } from '@lingui/react/macro';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

/** The inbox before the first group: how to get from nothing to a settled expense. */
export function FirstSteps({ signedIn }: { signedIn: boolean }) {
  const { t } = useLingui();
  const steps = [
    {
      title: t`Utwórz grupę`,
      text: t`Stuknij „Nowy”. Grupa może być na wyjazd, mieszkanie albo jeden rachunek.`,
    },
    {
      title: t`Dodaj osoby`,
      // A group created without an account stays local even after signing in (ADR-0021).
      text: signedIn
        ? t`Wyślij link albo wpisz imiona.`
        : t`Wpisz imiona. Żeby zapraszać linkiem, zaloguj się przed utworzeniem grupy.`,
    },
    {
      title: t`Dodaj wydatek`,
      text: t`Wpisz kwotę i za co. Tabwick wyliczy, kto komu oddaje.`,
    },
  ];
  return (
    <View style={styles.container}>
      <Text style={styles.heading} accessibilityRole="header">{t`Zacznij w trzech krokach`}</Text>
      {steps.map((step, index) => (
        <View key={step.title} accessible style={styles.step}>
          <View style={styles.number}>
            <Text style={styles.numberLabel}>{index + 1}</Text>
          </View>
          <View style={styles.stepText}>
            <Text style={styles.title}>{step.title}</Text>
            <Text style={styles.text}>{step.text}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    alignSelf: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 420,
    gap: theme.space(5),
    padding: theme.space(6),
  },
  heading: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
    textAlign: 'center',
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space(3),
  },
  number: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 32,
    minHeight: 32,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.primary,
  },
  numberLabel: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.onPrimary,
  },
  stepText: {
    flex: 1,
    gap: theme.space(1),
  },
  title: {
    fontSize: theme.font.sizeMd,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
  text: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
  },
}));
