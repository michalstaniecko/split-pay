import { useLingui } from '@lingui/react/macro';
import { Text } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Section } from '@/components/section';

/** The basics on one screen. The website's guide (`/how-it-works`) says the same: change both. */
export function HowItWorks() {
  const { t } = useLingui();
  const topics = [
    {
      title: t`Grupa`,
      text: t`Stuknij „Nowy”. „Szybki rachunek” to jeden wydatek, „Nowa grupa” jest na wyjazd albo wspólne mieszkanie.`,
    },
    {
      title: t`Osoby`,
      text: t`Wpisz imiona albo zaproś linkiem. Osoba w grupie nie musi mieć konta. Zapraszanie linkiem wymaga zalogowania.`,
    },
    {
      title: t`Wydatek`,
      text: t`Na dole grupy wpisz kwotę i za co: płacisz Ty, po równo. Pod „+” zmienisz płacącego, podział, walutę i datę.`,
    },
    {
      title: t`Poprawki`,
      text: t`Przytrzymaj wydatek, żeby go edytować albo usunąć.`,
    },
    {
      title: t`Rozliczenie`,
      text: t`Stuknij saldo na górze grupy, żeby zobaczyć, kto komu oddaje. Tabwick nie wysyła pieniędzy: zrób przelew, a potem zapisz spłatę.`,
    },
  ];
  return topics.map((topic) => (
    <Section key={topic.title} title={topic.title}>
      <Text style={styles.text}>{topic.text}</Text>
    </Section>
  ));
}

const styles = StyleSheet.create((theme) => ({
  text: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
}));
