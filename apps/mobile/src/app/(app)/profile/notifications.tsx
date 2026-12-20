import { SettingsPage } from '@/components/settings-page';
import { NotificationsSection } from '@/features/notifications/notification-switches';

export default function NotificationsScreen() {
  return (
    <SettingsPage>
      <NotificationsSection />
    </SettingsPage>
  );
}
