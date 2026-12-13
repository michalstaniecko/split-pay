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
    contact: 'Contact',
    contactTitle: 'Help and contact',
    contactDescription:
      'Where to report a bug, suggest a feature, ask a question, report a security vulnerability or ask about your data in Tabwick.',
    contactIntro: 'Pick the channel that fits what you want to tell us.',
    contactBugTitle: 'Report a bug',
    contactBugText: 'Something does not work as it should? Open an issue on GitHub and describe what happened.',
    contactBugLink: 'Report a bug on GitHub',
    contactFeatureTitle: 'Suggest a feature',
    contactFeatureText: 'Missing something? Tell us what you need and why.',
    contactFeatureLink: 'Suggest a feature on GitHub',
    contactPublicNote:
      'GitHub issues are public. Do not include personal data, amounts or group links in them.',
    contactSupportTitle: 'Questions and support',
    contactSupportText:
      'Have a question about Tabwick, or would rather not write on GitHub in public? Write to {email}.',
    contactSecurityTitle: 'Security vulnerability',
    contactSecurityText: 'Please do not report vulnerabilities in a public issue. Report them privately on GitHub.',
    contactSecurityLink: 'Report a vulnerability privately',
    contactPrivacyTitle: 'Privacy and your data',
    contactPrivacyText:
      'Questions about your data, account deletion, content reports and appeals: write to {email}.',
    contactPrivacyLink: 'Read the privacy policy',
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
    contact: 'Kontakt',
    contactTitle: 'Pomoc i kontakt',
    contactDescription:
      'Gdzie zgłosić błąd, zaproponować funkcję, zadać pytanie, zgłosić podatność albo zapytać o swoje dane w Tabwick.',
    contactIntro: 'Wybierz kanał, który pasuje do tego, co chcesz nam przekazać.',
    contactBugTitle: 'Zgłoś błąd',
    contactBugText: 'Coś nie działa tak, jak powinno? Otwórz zgłoszenie na GitHubie i opisz, co się stało.',
    contactBugLink: 'Zgłoś błąd na GitHubie',
    contactFeatureTitle: 'Zaproponuj funkcję',
    contactFeatureText: 'Czegoś brakuje? Napisz, czego potrzebujesz i dlaczego.',
    contactFeatureLink: 'Zaproponuj funkcję na GitHubie',
    contactPublicNote:
      'Zgłoszenia na GitHubie są publiczne. Nie wpisuj w nich danych osobowych, kwot ani linków do grup.',
    contactSupportTitle: 'Pytania i pomoc',
    contactSupportText:
      'Masz pytanie o Tabwick albo wolisz nie pisać publicznie na GitHubie? Napisz na {email}.',
    contactSecurityTitle: 'Podatność bezpieczeństwa',
    contactSecurityText: 'Nie zgłaszaj podatności w publicznym zgłoszeniu. Zgłoś je prywatnie na GitHubie.',
    contactSecurityLink: 'Zgłoś podatność prywatnie',
    contactPrivacyTitle: 'Prywatność i Twoje dane',
    contactPrivacyText:
      'Pytania o Twoje dane, usunięcie konta, zgłoszenia treści i odwołania: napisz na {email}.',
    contactPrivacyLink: 'Przeczytaj politykę prywatności',
    lastUpdated: 'Ostatnia aktualizacja',
    notFoundTitle: 'Nie ma takiej strony',
    notFoundText: 'Ta strona nie istnieje.',
    notFoundLink: 'Przejdź na stronę główną',
  },
} satisfies Record<Locale, Record<string, unknown>>;

export const sponsorUrl = 'https://github.com/sponsors/michalstaniecko';
export const sourceUrl = 'https://github.com/michalstaniecko/split-pay';
export const bugReportUrl = `${sourceUrl}/issues/new?template=bug_report.yml`;
export const featureRequestUrl = `${sourceUrl}/issues/new?template=feature_request.yml`;
export const securityAdvisoryUrl = `${sourceUrl}/security/advisories/new`;
/** The privacy mailbox, as in the privacy policy and terms (src/content/legal). */
export const privacyEmail = 'privacy@tabwick.app';
/** The general support mailbox for questions that do not fit a GitHub issue. */
export const supportEmail = 'support@tabwick.app';
