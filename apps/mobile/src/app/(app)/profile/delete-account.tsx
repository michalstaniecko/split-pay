import { SettingsPage } from '@/components/settings-page';
import { DeleteAccountSection } from '@/features/profile/delete-account-section';

export default function DeleteAccountScreen() {
  return (
    <SettingsPage>
      <DeleteAccountSection />
    </SettingsPage>
  );
}
