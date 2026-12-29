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
      text: t`Wpisz imiona osób, z którymi dzielisz koszty. Nie muszą mieć konta ani aplikacji.`,
    },
    {
      title: t`Udostępnianie grupy`,
      text: t`Stuknij ikonę udostępniania na górze grupy: wyślij zaproszenie, skopiuj link albo pokaż kod QR. Zaloguj się, zanim utworzysz grupę, bo grupy utworzonej bez konta nie da się udostępnić.`,
    },
    {
      title: t`Nowa osoba z e-mailem`,
      text: t`Nie wpisujesz jej adresu, tylko wysyłasz link do grupy. Ta osoba otwiera go w aplikacji, loguje się swoim e-mailem i stuka „Dołącz jako nowa osoba”.`,
    },
    {
      title: t`Osoba, którą masz już w grupie`,
      text: t`Stuknij trzy kropki na górze grupy, a potem „Wyślij link” przy jej imieniu. Po zalogowaniu przejmie swój profil razem z wydatkami.`,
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
