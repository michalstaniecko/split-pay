import { useLingui } from '@lingui/react/macro';
import { Stack } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { AdminGate, useSignOut } from '@/features/moderation/admin-gate';

/**
 * The web's signed-in area: the admin panel only (ADR-0028). Keep this free
 * of native-only code — no inbox anchor, offline sync, push, pending joins or
 * local databases (`(app)/_layout.tsx` has those for the app).
 */
export default function AdminWebLayout() {
  const { t } = useLingui();
  const { theme } = useUnistyles();
  return (
    <AdminGate>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.background },
          headerTintColor: theme.colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.colors.background },
        }}>
        <Stack.Screen
          name="admin"
          options={{ title: t`Panel administratora`, headerRight: () => <SignOutButton /> }}
        />
      </Stack>
    </AdminGate>
  );
}

function SignOutButton() {
  const { t } = useLingui();
  const { signOut, signingOut } = useSignOut();
  return (
    <Pressable accessibilityRole="button" disabled={signingOut} onPress={signOut} hitSlop={8} style={styles.button}>
      <Text style={styles.label}>{t`Wyloguj się`}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  button: {
    paddingHorizontal: theme.space(3),
  },
  label: {
    fontSize: theme.font.sizeMd,
    color: theme.colors.primary,
  },
}));
