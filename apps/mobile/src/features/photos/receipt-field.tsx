import { useLingui } from '@lingui/react/macro';
import { RECEIPT_MAX_DIMENSION } from '@split-pay/shared';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { askPhotoSource } from './ask-photo-source';
import { photoCacheKey } from './member-avatar';
import type { PhotoProblem, ReceiptDraft } from './photo-draft';
import { usePhotoProblemMessages } from './photo-messages';
import { type PhotoSource, pickPhoto } from './pick-photo';
import { useReceiptCheckConsent } from './receipt-check-consent';

/**
 * Adds or replaces the receipt photo of the full expense form (add and edit):
 * `choose` asks for the camera or the gallery. The photo is only prepared here
 * (downscaled, EXIF dropped); the form uploads it on save.
 */
export function useReceiptPhoto({
  problem,
  onChange,
}: {
  /** Why the last upload failed. */
  problem: PhotoProblem | null;
  onChange: (draft: ReceiptDraft) => void;
}): { choose: () => Promise<void>; error: string | null } {
  const { t } = useLingui();
  const messages = usePhotoProblemMessages();
  const askForConsent = useReceiptCheckConsent();
  const [denied, setDenied] = useState(false);

  const pick = async (source: PhotoSource) => {
    setDenied(false);
    try {
      const result = await pickPhoto(source, { maxDimension: RECEIPT_MAX_DIMENSION });
      if (result.status === 'picked') onChange({ kind: 'local', photo: result.photo });
      else if (result.status === 'denied') setDenied(true);
    } catch {
      setDenied(true);
    }
  };

  /** Asks for the camera or the gallery, then takes or picks the photo. */
  const choose = async () => {
    if (!(await askForConsent())) return;
    const source = await askPhotoSource({
      title: t`Zdjęcie paragonu`,
      camera: t`Zrób zdjęcie`,
      library: t`Z galerii`,
      cancel: t`Anuluj`,
    });
    if (source) await pick(source);
  };

  const error = denied ? t`Brak dostępu do aparatu. Wybierz zdjęcie z galerii.` : problem ? messages[problem] : null;
  return { choose, error };
}

function ReceiptImage({ uri, size }: { uri: string | null; size: 'thumbnail' | 'preview' | 'full' }) {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  if (uri === null) {
    return (
      <View style={[styles[size], styles.placeholder]}>
        <Icon name="Receipt" size={theme.font.sizeMd} color={theme.colors.textMuted} />
      </View>
    );
  }
  return (
    <Image
      source={{ uri, cacheKey: photoCacheKey(uri) }}
      style={styles[size]}
      contentFit={size === 'full' ? 'contain' : 'cover'}
      accessibilityLabel={t`Zdjęcie paragonu`}
    />
  );
}

export function ReceiptThumbnail({ uri }: { uri: string | null }) {
  return <ReceiptImage uri={uri} size="thumbnail" />;
}

/**
 * What can be done with the form's receipt photo. Tapping the preview shows
 * the whole photo; "Rozpisz kwoty na zdjęciu" leads to who pays for what.
 */
export function ReceiptActions({
  previewUri,
  error,
  onChoose,
  onRemove,
  onSplitAmounts,
}: {
  /** `null` while the stored photo's URL is unknown. */
  previewUri: string | null;
  error: string | null;
  onChoose: () => void;
  onRemove: () => void;
  /** Opens the amounts on the photo (ADR-0036); omitted where they can't be used. */
  onSplitAmounts?: ((photoUri: string) => void) | undefined;
}) {
  const { t } = useLingui();
  const [whole, setWhole] = useState(false);
  const showsWhole = whole && previewUri !== null;
  return (
    <View style={styles.actions}>
      <Pressable
        accessibilityRole="imagebutton"
        accessibilityLabel={showsWhole ? t`Pomniejsz zdjęcie` : t`Pokaż całe zdjęcie`}
        disabled={previewUri === null}
        onPress={() => setWhole(!whole)}>
        <ReceiptImage uri={previewUri} size={showsWhole ? 'full' : 'preview'} />
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {previewUri !== null && onSplitAmounts ? (
        <Button label={t`Rozpisz kwoty na zdjęciu`} onPress={() => onSplitAmounts(previewUri)} />
      ) : null}
      <Button variant="tertiary" label={t`Zmień zdjęcie`} onPress={onChoose} />
      <Button variant="destructive" label={t`Usuń zdjęcie`} onPress={onRemove} />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  actions: {
    gap: theme.space(2),
  },
  thumbnail: {
    width: 28,
    height: 36,
    borderRadius: theme.radius.sm / 2,
    backgroundColor: theme.colors.background,
  },
  preview: {
    width: 96,
    height: 128,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.background,
  },
  full: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.background,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.negative,
  },
}));
