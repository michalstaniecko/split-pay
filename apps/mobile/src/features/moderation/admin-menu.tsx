import { Pressable, ScrollView, Text } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Icon } from '@/components/icon';
import { ListGroup } from '@/components/list-group';
import { ListRow } from '@/components/list-row';
import { useFormatters } from '@/i18n/use-formatters';
import { ADMIN_SECTION_ICONS, type AdminSection } from './admin-sections';
import { type AdminMenuItem, useAdminMenu } from './use-admin-menu';

/** The admin panel's home on a narrow screen: every section as a row. */
export function AdminMenuList({ onOpen }: { onOpen: (section: AdminSection) => void }) {
  const { theme } = useUnistyles();
  const format = useFormatters();
  const items = useAdminMenu();
  return (
    <ListGroup>
      {items.map(({ section, label, waiting }) => (
        <ListRow
          key={section}
          kind="link"
          label={label}
          value={waiting ? format.count(waiting) : undefined}
          leading={<Icon name={ADMIN_SECTION_ICONS[section]} size={20} color={theme.colors.primary} />}
          onPress={() => onOpen(section)}
        />
      ))}
    </ListGroup>
  );
}

/** The admin panel's menu beside the open section on a wide screen. */
export function AdminSidebar({ current, onOpen }: { current: AdminSection; onOpen: (section: AdminSection) => void }) {
  const items = useAdminMenu();
  return (
    <ScrollView style={styles.sidebar} contentContainerStyle={styles.sidebarItems}>
      {items.map((item) => (
        <SidebarItem
          key={item.section}
          item={item}
          selected={item.section === current}
          onPress={() => onOpen(item.section)}
        />
      ))}
    </ScrollView>
  );
}

function SidebarItem({
  item: { section, label, waiting },
  selected,
  onPress,
}: {
  item: AdminMenuItem;
  selected: boolean;
  onPress: () => void;
}) {
  const { theme } = useUnistyles();
  const format = useFormatters();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.item, selected && styles.selectedItem, pressed && styles.pressed]}>
      <Icon
        name={ADMIN_SECTION_ICONS[section]}
        size={20}
        color={selected ? theme.colors.primary : theme.colors.textMuted}
      />
      <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
      {waiting ? <Text style={styles.waiting}>{format.count(waiting)}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  sidebar: {
    flexGrow: 0,
    flexShrink: 0,
    width: 296,
    borderEndWidth: 1,
    borderColor: theme.colors.border,
  },
  sidebarItems: {
    gap: theme.space(1),
    padding: theme.space(3),
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space(3),
    minHeight: 44,
    paddingHorizontal: theme.space(3),
    paddingVertical: theme.space(2),
    borderRadius: theme.radius.md,
  },
  selectedItem: {
    backgroundColor: theme.colors.surface,
  },
  pressed: {
    opacity: 0.6,
  },
  label: {
    flex: 1,
    fontSize: theme.font.sizeMd,
    color: theme.colors.text,
  },
  selectedLabel: {
    fontWeight: theme.font.weightBold,
  },
  waiting: {
    fontSize: theme.font.sizeSm,
    fontWeight: theme.font.weightBold,
    color: theme.colors.primary,
  },
}));
