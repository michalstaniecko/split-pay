import { useLingui } from '@lingui/react/macro';
import { Button } from '@/components/button';
import { usePrivacyOptions } from './ad-consent';

/**
 * "Ustawienia prywatności reklam" (#137), in Profile and the signed-out Settings: shown only
 * when Google UMP requires a way back to the ad consent form.
 */
export function PrivacyOptionsButton() {
  const { t } = useLingui();
  const privacyOptions = usePrivacyOptions();
  if (!privacyOptions.required) return null;
  return (
    <Button variant="secondary" label={t`Ustawienia prywatności reklam`} onPress={() => void privacyOptions.open()} />
  );
}
