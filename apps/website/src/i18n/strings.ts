import type { Locale } from './paths';

/**
 * Website copy. A draft for the product owner to edit; terms follow GLOSSARY.md
 * (group, trip, quick bill, settle-up, member without account).
 */
export const strings = {
  en: {
    languageName: 'English',
    switchLanguage: 'Language',
    homeTitle: 'Tabwick: split expenses with friends',
    homeDescription:
      'Split trips, shared flats and one-off bills with friends. Tabwick works out who pays back whom, and it is free.',
    pitch: 'Split expenses with friends, from one dinner to a two-week trip.',
    featuresHeading: 'What it does',
    features: [
      {
        title: 'Groups and trips',
        text: 'A group for the flat, or a trip with dates where everyone pays only for the days they were there.',
      },
      {
        title: 'Quick bill',
        text: 'One dinner, one sheet: enter the amount, pick who was there, done.',
      },
      {
        title: 'Settle-up',
        text: 'Tabwick works out the fewest transfers that bring everyone to zero.',
      },
      {
        title: 'Works without an account',
        text: 'Start on your phone without signing up. Friends without the app can follow along from a link.',
      },
    ],
    downloadHeading: 'Get the app',
    appStore: 'Download on the App Store',
    playStore: 'Get it on Google Play',
    comingSoon: 'Coming soon to the App Store and Google Play.',
    sponsor: 'Tabwick is free, with no ads. If you like it, support it on GitHub Sponsors.',
    sponsorLink: 'GitHub Sponsors',
    privacy: 'Privacy policy',
    terms: 'Terms of service',
    sourceCode: 'Source code',
    lastUpdated: 'Last updated',
    notFoundTitle: 'Page not found',
    notFoundText: 'This page does not exist.',
    notFoundLink: 'Go to the home page',
  },
  pl: {
    languageName: 'Polski',
    switchLanguage: 'Język',
    homeTitle: 'Tabwick: dziel wydatki ze znajomymi',
    homeDescription:
      'Dziel koszty wyjazdów, wspólnego mieszkania i jednorazowych rachunków. Tabwick wyliczy, kto komu ile oddaje, za darmo.',
    pitch: 'Dziel wydatki ze znajomymi, od jednej kolacji po dwutygodniowy wyjazd.',
    featuresHeading: 'Co potrafi',
    features: [
      {
        title: 'Grupy i wyjazdy',
        text: 'Grupa na mieszkanie albo wyjazd z datami, na którym każdy płaci tylko za dni, kiedy był.',
      },
      {
        title: 'Szybki rachunek',
        text: 'Jedna kolacja, jeden formularz: wpisz kwotę, wybierz, kto był, gotowe.',
      },
      {
        title: 'Rozliczenie',
        text: 'Tabwick wylicza najmniej przelewów, po których wszyscy są rozliczeni.',
      },
      {
        title: 'Działa bez konta',
        text: 'Zacznij na telefonie bez rejestracji. Znajomi bez aplikacji śledzą grupę z linku.',
      },
    ],
    downloadHeading: 'Pobierz aplikację',
    appStore: 'Pobierz z App Store',
    playStore: 'Pobierz z Google Play',
    comingSoon: 'Wkrótce w App Store i Google Play.',
    sponsor: 'Tabwick jest darmowy i bez reklam. Jeśli Ci się podoba, wesprzyj go przez GitHub Sponsors.',
    sponsorLink: 'GitHub Sponsors',
    privacy: 'Polityka prywatności',
    terms: 'Regulamin',
    sourceCode: 'Kod źródłowy',
    lastUpdated: 'Ostatnia aktualizacja',
    notFoundTitle: 'Nie ma takiej strony',
    notFoundText: 'Ta strona nie istnieje.',
    notFoundLink: 'Przejdź na stronę główną',
  },
} satisfies Record<Locale, Record<string, unknown>>;

export const sponsorUrl = 'https://github.com/sponsors/michalstaniecko';
export const sourceUrl = 'https://github.com/michalstaniecko/split-pay';
