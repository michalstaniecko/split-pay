import { useLingui } from '@lingui/react/macro';
import type { ReactNode } from 'react';
import { ScrollView, Text } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

/** A group without entries: what the composer below records. An archived group has no composer. */
export function EmptyConversation({ archived }: { archived: boolean }) {
  const { t } = useLingui();
  if (archived) {
    return (
      <CenteredScroll>
        <Text style={styles.title}>{t`Brak wpisów`}</Text>
      </CenteredScroll>
    );
  }
  return (
    <CenteredScroll>
      <Text style={styles.title}>{t`Dodaj pierwszy wydatek`}</Text>
      <Text style={styles.text}>
        {t`Wpisz na dole kwotę i za co. Zapiszemy, że płacisz Ty, i podzielimy po równo.`}
      </Text>
      <Text style={styles.text}>{t`Płacił ktoś inny albo dzielicie inaczej? Stuknij „+”.`}</Text>
    </CenteredScroll>
  );
}

/** Centred while it fits; scrolls with large text or the keyboard open. */
function CenteredScroll({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      alwaysBounceVertical={false}
      keyboardDismissMode="interactive"
      keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space(2),
    padding: theme.space(6),
  },
  title: {
    fontSize: theme.font.sizeLg,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
    textAlign: 'center',
  },
  text: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
}));
