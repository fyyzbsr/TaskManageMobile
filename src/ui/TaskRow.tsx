import { Pressable, StyleSheet, Text, View } from 'react-native';
import { priorityOf, type Task } from '../data/types';
import type { Theme } from './theme';

interface Props {
  task: Task;
  theme: Theme;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onToggle: () => void;
  onPress: () => void;
  onMove: (direction: 'up' | 'down') => void;
}

export function TaskRow({ task, theme, canMoveUp, canMoveDown, onToggle, onPress, onMove }: Props) {
  const priority = priorityOf(task.priority);
  const arrow = (direction: 'up' | 'down', enabled: boolean) => (
    <Pressable
      onPress={() => onMove(direction)}
      disabled={!enabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={direction === 'up' ? 'Yukarı taşı' : 'Aşağı taşı'}
      style={styles.arrow}
    >
      <Text style={{ color: theme.muted, opacity: enabled ? 1 : 0.2 }}>{direction === 'up' ? '▲' : '▼'}</Text>
    </Pressable>
  );

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderLeftColor: priority.color }]}>
      <Pressable
        onPress={onToggle}
        hitSlop={10}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: task.done }}
        accessibilityLabel={`${task.title} tamamlandı`}
        style={[styles.check, { borderColor: priority.color, backgroundColor: task.done ? priority.color : 'transparent' }]}
      >
        {task.done && <Text style={styles.tick}>✓</Text>}
      </Pressable>
      <Pressable style={styles.body} onPress={onPress} accessibilityRole="button">
        <Text
          numberOfLines={2}
          style={[styles.title, { color: task.done ? theme.muted : theme.text }, task.done && styles.struck]}
        >
          {task.title}
        </Text>
        {!!task.note && (
          <Text numberOfLines={1} style={{ color: theme.muted, fontSize: 13 }}>
            {task.note}
          </Text>
        )}
        <Text style={{ color: priority.color, fontSize: 12, fontWeight: '600' }}>{priority.label}</Text>
      </Pressable>
      {!task.done && (
        <View>
          {arrow('up', canMoveUp)}
          {arrow('down', canMoveDown)}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, borderLeftWidth: 5, padding: 12 },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  tick: { color: '#FFFFFF', fontWeight: '700' },
  body: { flex: 1, gap: 3 },
  title: { fontSize: 16, fontWeight: '600' },
  struck: { textDecorationLine: 'line-through' },
  arrow: { paddingHorizontal: 8, paddingVertical: 5 },
});
