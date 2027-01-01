import { Pressable, ScrollView, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { MarkDots } from './mark-dots';
import type { MemberMark } from './member-marks';

export interface StripMember {
  id: string;
  name: string;
  mark: MemberMark | undefined;
  /** Already formatted; a dash when there is none. */
  amount: string;
  selected: boolean;
}

/** The members side by side, each with an amount: whom items go to, or who shares one. */
export function MemberStrip({
  members,
  label,
  role,
  onPress,
}: {
  members: readonly StripMember[];
  label: string;
  /** `radio`: one person is picked; `checkbox`: any number of them. */
  role: 'radio' | 'checkbox';
  onPress: (memberId: string) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.scroll}>
      <View style={styles.row} accessibilityRole={role === 'radio' ? 'radiogroup' : undefined} accessibilityLabel={label}>
        {members.map((member) => (
          <Pressable
            key={member.id}
            accessibilityRole={role}
            accessibilityState={{ checked: member.selected }}
            accessibilityLabel={`${member.name}, ${member.amount}`}
            onPress={() => onPress(member.id)}
            style={[styles.member, member.selected && { borderColor: member.mark?.color }]}>
            {member.mark ? <MarkDots marks={[member.mark]} size={24} /> : null}
            <Text style={styles.name} numberOfLines={1}>
              {member.name}
            </Text>
            <Text style={styles.amount}>{member.amount}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  scroll: {
    flexGrow: 0,
  },
  row: {
    flexDirection: 'row',
    gap: theme.space(2),
  },
  member: {
    alignItems: 'center',
    gap: theme.space(0.5),
    minWidth: 80,
    maxWidth: 128,
    padding: theme.space(2),
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  name: {
    fontSize: theme.font.sizeSm,
    color: theme.colors.text,
  },
  amount: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.text,
  },
}));
