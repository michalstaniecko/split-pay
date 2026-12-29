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
    launchSoon: 'Launching very soon',
    heroTitle: 'Split expenses with friends',
    heroText:
      'From one dinner to a two-week trip. You enter what you paid for, and Tabwick works out who pays back whom.',
    storeSoon: 'coming soon',
    screenAlt: {
      inbox: 'The Tabwick inbox with four groups: a ski weekend, a dinner club, flatmates and a trip to Lisbon.',
      conversation: 'The Lisbon trip in Tabwick: expenses shown as chat messages, with "You are owed €413.76" on top.',
      balances: 'Balances of the Lisbon trip, with the three transfers that settle the whole group.',
    },
    tourHeading: 'See it in action',
    tour: {
      split: {
        title: 'Split it your way',
        text: 'Equally, by exact amounts or by shares. Personal items go to one person, and several people can pay for one expense.',
        alt: 'The expense form: a seafood lunch for €86.40 split equally between four people, €21.60 each.',
        chips: [
          { label: 'Seafood lunch', value: '€86.40' },
          { label: 'Your share', value: '€21.60' },
          { label: 'Split between', value: '4 people' },
        ],
      },
      settle: {
        title: 'Settle in the fewest transfers',
        text: 'Everyone sees their balance, and Tabwick works out the fewest transfers that bring everyone to zero.',
        alt: 'The balances sheet: a balance for each person and a list of who pays whom.',
        chips: [
          { label: 'Sam → you', value: '€230.01' },
          { label: 'You are owed', value: '+€413.76' },
          { label: 'Priya → you', value: '€133.67' },
        ],
      },
      stats: {
        title: 'See where the money went',
        text: 'What each person paid and used on each day, and expenses by category.',
        alt: 'Trip stats: a table of days and people, and expenses by category.',
        chips: [
          { label: '🏠 Accommodation', value: '€640.00' },
          { label: '🍕 Food', value: '€411.10' },
          { label: '🎟️ Entertainment', value: '€260.00' },
        ],
      },
      dark: {
        title: 'Light or dark',
        text: 'Two themes, Fresh and Classic, each in a light and a dark version.',
        alt: 'The flatmates group in the dark theme, with rent, groceries and a settlement.',
        chips: [
          { label: '🛒 Groceries', value: '£54.27' },
          { label: 'You are owed', value: '£350.22' },
          { label: '🚰 Water bill', value: '£42.60' },
        ],
      },
    },
    featuresHeading: 'What else it does',
    features: {
      trips: {
        title: 'Groups and trips',
        text: 'A group for the flat, or a trip with dates where everyone pays only for the days they were there.',
      },
      quickBill: {
        title: 'Quick bill',
        text: 'One dinner, one sheet: enter the amount, pick who was there, done.',
        amount: '€86.40',
      },
      currency: {
        title: 'Any currency',
        text: 'The European Central Bank rate is saved with each expense, and you can change it.',
      },
      link: {
        title: 'Friends without the app',
        text: 'Send them the group link: they see the settle-up and the expenses in their browser.',
      },
      noAccount: {
        title: 'Works without an account',
        text: 'Start a group on your phone without signing up. The data stays on your device.',
        email: 'email',
        password: 'password',
      },
      offline: {
        title: 'Works offline',
        text: 'Add expenses without a connection. They are sent once you are back online.',
        first: 'Train to Sintra · €22.00',
        second: 'Lunch · €18.00 · waiting for a connection',
      },
    },
    downloadHeading: 'Get the app',
    appStore: 'Download on the App Store',
    playStore: 'Get it on Google Play',
    downloadText: 'Tabwick is free on iPhone and Android.',
    launchHeading: 'Launching very soon',
    launchText: 'Tabwick is about to arrive on the App Store and Google Play, free on iPhone and Android.',
    guideTitle: 'How it works',
    guideDescription: 'The basics of Tabwick: create a group, share it, add people and expenses, fix a mistake and settle up.',
    guideIntro: 'From the first group to the last transfer, in six steps.',
    guide: {
      group: {
        title: 'Create a group',
        text: [
          'Tap “New” on the list of groups.',
          '“Quick bill” is for one expense, such as a dinner. “New group” is for a trip or a shared flat.',
        ],
      },
      people: {
        title: 'Add people',
        text: [
          'Type the names of the people you split costs with. They don’t need an account or the app.',
          'Want to share the group? Sign in before you create it: a group created without an account stays on your phone, even if you sign in later.',
        ],
      },
      sharing: {
        title: 'Share the group',
        text: [
          'Tap the share icon at the top of the group, then send an invite, copy the link or show the QR code. Without the app, the link opens a read-only view in the browser.',
          'A new person with an email: you don’t type their address, you send them the link. They open it in the app, sign in with their email and tap “Join as a new person”.',
          'Someone whose name is already in the group: tap the three dots at the top of the group, then “Send link” next to their name. Once signed in, they take over their profile with its expenses.',
        ],
      },
      expense: {
        title: 'Add an expense',
        text: [
          'At the bottom of the group, enter the amount and what it was for, then send. Tabwick records that you paid and splits it equally.',
          'Someone else paid, or splitting another way? Tap “+” to change the payer, split, currency or date.',
        ],
      },
      corrections: {
        title: 'Fix a mistake',
        text: ['Press and hold an expense to edit or delete it.'],
      },
      settlingUp: {
        title: 'Settle up',
        text: [
          'Tap the balance at the top of the group to see who pays back whom.',
          'Tabwick doesn’t send money: make the transfer yourself, then tap “Pay back” and save the settlement.',
        ],
      },
    },
    guideMore: 'Still have a question?',
    guideInvite: 'New to Tabwick?',
    guideInviteLink: 'See how to start in six steps',
    sponsor: 'Tabwick is free, and the mobile apps show ads. If you like it, support it on GitHub Sponsors.',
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
    launchSoon: 'Premiera już za chwilę',
    heroTitle: 'Dziel wydatki ze znajomymi',
    heroText:
      'Od jednej kolacji po dwutygodniowy wyjazd. Wpisujesz, za co płacisz, a Tabwick wylicza, kto komu ile oddaje.',
    storeSoon: 'już wkrótce',
    screenAlt: {
      inbox: 'Lista grup w Tabwick: weekend na nartach, klub kolacyjny, współlokatorzy i wyjazd do Lizbony.',
      conversation: 'Wyjazd do Lizbony w Tabwick: wydatki wyglądają jak wiadomości, a na górze widać saldo +413,76 €.',
      balances: 'Salda wyjazdu do Lizbony i trzy przelewy, które rozliczają całą grupę.',
    },
    tourHeading: 'Zobacz, jak to działa',
    tour: {
      split: {
        title: 'Dziel tak, jak chcesz',
        text: 'Po równo, dokładnymi kwotami albo według udziałów. Pozycje osobiste trafiają do jednej osoby, a za jeden wydatek może zapłacić kilka osób.',
        alt: 'Formularz wydatku: obiad za 86,40 € podzielony po równo na cztery osoby, po 21,60 €.',
        chips: [
          { label: 'Obiad', value: '86,40 €' },
          { label: 'Twój udział', value: '21,60 €' },
          { label: 'Podział na', value: '4 osoby' },
        ],
      },
      settle: {
        title: 'Rozlicz się w kilku przelewach',
        text: 'Każdy widzi swoje saldo, a Tabwick wylicza najmniej przelewów, po których wszyscy są rozliczeni.',
        alt: 'Ekran sald: saldo każdej osoby i lista, kto komu oddaje.',
        chips: [
          { label: 'Sam → Ty', value: '230,01 €' },
          { label: 'Dostaniesz', value: '+413,76 €' },
          { label: 'Priya → Ty', value: '133,67 €' },
        ],
      },
      stats: {
        title: 'Sprawdź, gdzie poszły pieniądze',
        text: 'Ile każda osoba zapłaciła i zużyła w poszczególne dni oraz wydatki według kategorii.',
        alt: 'Statystyki wyjazdu: tabela dni i osób oraz wydatki według kategorii.',
        chips: [
          { label: '🏠 Nocleg', value: '640,00 €' },
          { label: '🍕 Jedzenie', value: '411,10 €' },
          { label: '🎟️ Rozrywka', value: '260,00 €' },
        ],
      },
      dark: {
        title: 'Jasny albo ciemny',
        text: 'Dwa motywy, Fresh i Classic, każdy w wersji jasnej i ciemnej.',
        alt: 'Grupa współlokatorów w ciemnym motywie: czynsz, zakupy i spłata.',
        chips: [
          { label: '🛒 Zakupy', value: '54,27 £' },
          { label: 'Dostaniesz', value: '350,22 £' },
          { label: '🚰 Woda', value: '42,60 £' },
        ],
      },
    },
    featuresHeading: 'Co jeszcze potrafi',
    features: {
      trips: {
        title: 'Grupy i wyjazdy',
        text: 'Grupa na mieszkanie albo wyjazd z datami, na którym każdy płaci tylko za dni, kiedy był.',
      },
      quickBill: {
        title: 'Szybki rachunek',
        text: 'Jedna kolacja, jeden formularz: wpisz kwotę, wybierz, kto był, gotowe.',
        amount: '86,40 €',
      },
      currency: {
        title: 'Dowolna waluta',
        text: 'Kurs Europejskiego Banku Centralnego zapisuje się przy każdym wydatku i możesz go poprawić.',
      },
      link: {
        title: 'Znajomi bez aplikacji',
        text: 'Wyślij im link grupy: rozliczenie i wydatki zobaczą w przeglądarce.',
      },
      noAccount: {
        title: 'Działa bez konta',
        text: 'Załóż grupę na telefonie bez rejestracji. Dane zostają na Twoim urządzeniu.',
        email: 'e-mail',
        password: 'hasło',
      },
      offline: {
        title: 'Działa offline',
        text: 'Dodawaj wydatki bez internetu. Wyślą się, gdy odzyskasz połączenie.',
        first: 'Pociąg do Sintry · 22,00 €',
        second: 'Obiad · 18,00 € · czeka na połączenie',
      },
    },
    downloadHeading: 'Pobierz aplikację',
    appStore: 'Pobierz z App Store',
    playStore: 'Pobierz z Google Play',
    downloadText: 'Tabwick jest darmowy na iPhonie i Androidzie.',
    launchHeading: 'Premiera już za chwilę',
    launchText: 'Tabwick lada moment pojawi się w App Store i Google Play, za darmo na iPhone’a i Androida.',
    guideTitle: 'Jak to działa',
    guideDescription: 'Podstawy Tabwick: jak założyć i udostępnić grupę, dodać osoby i wydatki, poprawić błąd i się rozliczyć.',
    guideIntro: 'Od pierwszej grupy do ostatniego przelewu, w sześciu krokach.',
    guide: {
      group: {
        title: 'Utwórz grupę',
        text: [
          'Na liście grup stuknij „Nowy”.',
          '„Szybki rachunek” to jeden wydatek, na przykład kolacja. „Nowa grupa” jest na wyjazd albo wspólne mieszkanie.',
        ],
      },
      people: {
        title: 'Dodaj osoby',
        text: [
          'Wpisz imiona osób, z którymi dzielisz koszty. Nie muszą mieć konta ani aplikacji.',
          'Chcesz udostępnić grupę? Zaloguj się, zanim ją utworzysz. Grupa utworzona bez konta zostaje na Twoim telefonie, nawet jeśli zalogujesz się później.',
        ],
      },
      sharing: {
        title: 'Udostępnij grupę',
        text: [
          'Stuknij ikonę udostępniania na górze grupy, a potem wyślij zaproszenie, skopiuj link albo pokaż kod QR. Bez aplikacji link otwiera podgląd grupy w przeglądarce.',
          'Nowa osoba z e-mailem: nie wpisujesz jej adresu, tylko wysyłasz link. Ta osoba otwiera go w aplikacji, loguje się swoim e-mailem i stuka „Dołącz jako nowa osoba”.',
          'Osoba, której imię jest już w grupie: stuknij trzy kropki na górze grupy, a potem „Wyślij link” przy jej imieniu. Po zalogowaniu przejmie swój profil razem z wydatkami.',
        ],
      },
      expense: {
        title: 'Dodaj wydatek',
        text: [
          'Na dole grupy wpisz kwotę i za co, a potem wyślij. Tabwick zapisze, że płacisz Ty, i podzieli po równo.',
          'Płacił ktoś inny albo dzielicie inaczej? Pod „+” zmienisz płacącego, podział, walutę i datę.',
        ],
      },
      corrections: {
        title: 'Popraw błąd',
        text: ['Przytrzymaj wydatek, żeby go edytować albo usunąć.'],
      },
      settlingUp: {
        title: 'Rozliczcie się',
        text: [
          'Stuknij saldo na górze grupy, żeby zobaczyć, kto komu oddaje.',
          'Tabwick nie wysyła pieniędzy: zrób przelew, a potem stuknij „Oddaj” i zapisz spłatę.',
        ],
      },
    },
    guideMore: 'Masz jeszcze pytanie?',
    guideInvite: 'Zaczynasz z Tabwick?',
    guideInviteLink: 'Zobacz, jak zacząć w sześciu krokach',
    sponsor: 'Tabwick jest darmowy, a aplikacje mobilne wyświetlają reklamy. Jeśli Ci się podoba, wesprzyj go przez GitHub Sponsors.',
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
