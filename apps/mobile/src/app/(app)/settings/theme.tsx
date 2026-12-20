import { SettingsPage } from '@/components/settings-page';
import { ThemePicker } from '@/features/theme/theme-picker';

export default function ThemeScreen() {
  return (
    <SettingsPage>
      <ThemePicker />
    </SettingsPage>
  );
}
