# Native date picker instead of our own calendar

Dates (an entry date, a trip's start and end) are chosen with the platform's own picker: `@react-native-community/datetimepicker` on iOS and Android, and the browser's date input on web, behind one shared component whose value stays a `LocalDate` (`YYYY-MM-DD`). We picked it over a calendar of our own because it is less code to keep, and screen readers and locale handling come with it. The cost is a new native module, so a new store build, and a picker that looks different on each platform.

## Considered Options

- **Our own JS calendar in a sheet, styled with `packages/ui` tokens**: rejected. It would look the same everywhere, follow the Fresh/Classic themes and could highlight trip days, but we would own its accessibility, RTL and locale handling.

## Consequences

- The picker does not take the Fresh/Classic colours (iOS takes only the accent colour). Only the field that opens it follows our themes.
- The picker cannot mark trip days. An entry date is not limited to the trip dates or to today; the picker just opens on the default entry date.
- On iOS the field opens the system's inline calendar right below it, as Calendar and Reminders do, instead of the `compact` picker: the compact pill shows the date itself, so next to our field (the date with its weekday) the date appeared twice. In the expense form the date is a row, and the same inline calendar opens in a panel over the form; on Android the row opens the system dialog directly.
