import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PRIORITIES, type Priority, type Task, type TaskInput } from '../data/types';
import type { Theme } from './theme';

interface Props {
  /** null: yeni görev */
  task: Task | null;
  theme: Theme;
  onSave: (input: TaskInput) => void;
  onDelete: (task: Task) => void;
  onClose: () => void;
}

export function TaskEditor({ task, theme, onSave, onDelete, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState(task?.title ?? '');
  const [note, setNote] = useState(task?.note ?? '');
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 1);
  const valid = title.trim().length > 0;
  const input = [styles.input, { color: theme.text, borderColor: theme.border }];

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Kapat" />
        <View style={[styles.sheet, { backgroundColor: theme.card, paddingBottom: insets.bottom + 16 }]}>
          <Text style={[styles.heading, { color: theme.text }]}>{task ? 'Görevi düzenle' : 'Yeni görev'}</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Ne yapılacak?"
            placeholderTextColor={theme.muted}
            autoFocus={!task}
            maxLength={120}
            style={input}
          />
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Not (isteğe bağlı)"
            placeholderTextColor={theme.muted}
            multiline
            maxLength={1000}
            style={[input, styles.note]}
          />
          <View style={styles.chips}>
            {PRIORITIES.map((p) => {
              const selected = p.value === priority;
              return (
                <Pressable
                  key={p.value}
                  onPress={() => setPriority(p.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  style={[styles.chip, { borderColor: p.color, backgroundColor: selected ? p.color : 'transparent' }]}
                >
                  <Text style={{ color: selected ? '#FFFFFF' : theme.text, fontWeight: '600' }}>{p.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.actions}>
            {task && (
              <Pressable onPress={() => onDelete(task)} style={styles.textButton} accessibilityRole="button">
                <Text style={{ color: theme.danger, fontWeight: '600' }}>Sil</Text>
              </Pressable>
            )}
            <View style={styles.fill} />
            <Pressable onPress={onClose} style={styles.textButton} accessibilityRole="button">
              <Text style={{ color: theme.muted, fontWeight: '600' }}>Vazgeç</Text>
            </Pressable>
            <Pressable
              onPress={() => onSave({ title, note, priority })}
              disabled={!valid}
              accessibilityRole="button"
              style={[styles.save, { backgroundColor: theme.primary, opacity: valid ? 1 : 0.4 }]}
            >
              <Text style={{ color: theme.onPrimary, fontWeight: '700' }}>Kaydet</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { padding: 16, gap: 12, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  heading: { fontSize: 18, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  note: { minHeight: 80, maxHeight: 140, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  textButton: { paddingHorizontal: 10, paddingVertical: 10 },
  save: { borderRadius: 12, paddingHorizontal: 22, paddingVertical: 11 },
});
