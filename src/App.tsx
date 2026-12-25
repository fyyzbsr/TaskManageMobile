import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  Alert, FlatList, Linking, Pressable, StyleSheet, Switch, Text, TextInput, View,
} from 'react-native';
import { requestPinWidget } from 'react-native-android-widget';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Task } from './data/types';
import { ACTION_COMPLETE, ACTION_NEW } from './surfaces/notification';
import { NEW_TASK_URI, WIDGET_NAME } from './surfaces/TaskWidget';
import { TaskEditor } from './ui/TaskEditor';
import { TaskRow } from './ui/TaskRow';
import { useTheme } from './ui/theme';
import { useTasks } from './useTasks';

export default function App() {
  return (
    <SafeAreaProvider>
      <Home />
    </SafeAreaProvider>
  );
}

/** undefined: kapalı, null: yeni görev, Task: düzenleme */
type Editing = Task | null | undefined;

function Home() {
  const theme = useTheme();
  const { active, done, notificationOn, ready, error, mutate, toggleNotification } = useTasks();
  const [tab, setTab] = useState<'active' | 'done'>('active');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Editing>(undefined);
  const [deleted, setDeleted] = useState<Task | null>(null);
  const handled = useRef<string | null>(null);

  // Widget'taki "+" ve bildirim düğmeleri.
  useEffect(() => {
    const openLink = (url: string | null | undefined) => {
      if (url?.startsWith(NEW_TASK_URI)) setEditing(null);
    };
    Linking.getInitialURL().then(openLink);
    const link = Linking.addEventListener('url', ({ url }) => openLink(url));

    const respond = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const key = `${response.actionIdentifier}:${response.notification.date}`;
      if (handled.current === key) return;
      handled.current = key;
      const topId = response.notification.request.content.data?.topId;
      if (response.actionIdentifier === ACTION_NEW) setEditing(null);
      if (response.actionIdentifier === ACTION_COMPLETE && typeof topId === 'number') {
        mutate((repo) => repo.setDone(topId, true));
      }
      Notifications.clearLastNotificationResponse();
    };
    respond(Notifications.getLastNotificationResponse());
    const responses = Notifications.addNotificationResponseReceivedListener(respond);

    return () => {
      link.remove();
      responses.remove();
    };
  }, [mutate]);

  useEffect(() => {
    if (!deleted) return;
    const timer = setTimeout(() => setDeleted(null), 5000);
    return () => clearTimeout(timer);
  }, [deleted]);

  const source = tab === 'active' ? active : done;
  const needle = query.trim().toLocaleLowerCase('tr');
  const shown = needle
    ? source.filter((t) => `${t.title} ${t.note}`.toLocaleLowerCase('tr').includes(needle))
    : source;

  const pinWidget = async () => {
    const accepted = await requestPinWidget({ widgetName: WIDGET_NAME }).catch(() => false);
    if (!accepted) {
      Alert.alert('Widget ekle', 'Ana ekranda boş bir yere uzun basın → Widget\'lar → Görev Vakti.');
    }
  };

  const onToggleNotification = async (on: boolean) => {
    if (!(await toggleNotification(on))) {
      Alert.alert('Bildirim izni kapalı', 'Bildirimi görmek için uygulama ayarlarından izin verin.', [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Ayarları aç', onPress: () => Linking.openSettings() },
      ]);
    }
  };

  const remove = (task: Task) => {
    setEditing(undefined);
    setDeleted(task);
    mutate((repo) => repo.remove(task.id));
  };

  const clearDone = () =>
    Alert.alert('Tamamlananları sil', `${done.length} görev kalıcı olarak silinecek.`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => mutate((repo) => repo.clearDone()) },
    ]);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.background }]}>
      <StatusBar style="auto" />
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Görev Vakti</Text>
        <Text style={{ color: theme.muted }}>
          {active.length} bekleyen · {active.filter((t) => t.priority === 3).length} acil
        </Text>
      </View>

      <View style={[styles.panel, { backgroundColor: theme.card }]}>
        <Text style={{ color: theme.text, flex: 1 }}>Kalıcı bildirim</Text>
        <Switch
          value={notificationOn}
          onValueChange={onToggleNotification}
          trackColor={{ true: theme.primary }}
          accessibilityLabel="Kalıcı bildirim"
        />
        <Pressable onPress={pinWidget} style={[styles.outline, { borderColor: theme.primary }]} accessibilityRole="button">
          <Text style={{ color: theme.primary, fontWeight: '600' }}>Widget ekle</Text>
        </Pressable>
      </View>

      <View style={styles.tabs}>
        {(['active', 'done'] as const).map((key) => (
          <Pressable
            key={key}
            onPress={() => setTab(key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === key }}
            style={[styles.tab, { borderBottomColor: tab === key ? theme.primary : 'transparent' }]}
          >
            <Text style={{ color: tab === key ? theme.primary : theme.muted, fontWeight: '700' }}>
              {key === 'active' ? 'Yapılacak' : 'Tamamlanan'}
            </Text>
          </Pressable>
        ))}
      </View>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Ara…"
        placeholderTextColor={theme.muted}
        style={[styles.search, { backgroundColor: theme.card, color: theme.text }]}
      />

      {error && <Text style={{ color: theme.danger, paddingHorizontal: 16 }}>Hata: {error}</Text>}

      <FlatList
        data={shown}
        keyExtractor={(t) => String(t.id)}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          ready ? (
            <Text style={[styles.empty, { color: theme.muted }]}>
              {needle ? 'Eşleşen görev yok.' : tab === 'active' ? 'Liste boş. + ile ilk görevini ekle.' : 'Henüz tamamlanan yok.'}
            </Text>
          ) : undefined
        }
        ListFooterComponent={
          tab === 'done' && done.length > 0 ? (
            <Pressable onPress={clearDone} style={styles.clear} accessibilityRole="button">
              <Text style={{ color: theme.danger, fontWeight: '600' }}>Tamamlananları temizle</Text>
            </Pressable>
          ) : undefined
        }
        renderItem={({ item, index }) => (
          <TaskRow
            task={item}
            theme={theme}
            // Arama açıkken sıralama kapalı: gizli satırlarla yer değiştirmek kafa karıştırır.
            canMoveUp={!needle && shown[index - 1]?.priority === item.priority}
            canMoveDown={!needle && shown[index + 1]?.priority === item.priority}
            onToggle={() => mutate((repo) => repo.setDone(item.id, !item.done))}
            onPress={() => setEditing(item)}
            onMove={(direction) => mutate((repo) => repo.move(item.id, direction))}
          />
        )}
      />

      {deleted ? (
        <View style={[styles.snackbar, { backgroundColor: theme.snackbar }]}>
          <Text style={styles.snackText} numberOfLines={1}>“{deleted.title}” silindi</Text>
          <Pressable
            hitSlop={10}
            accessibilityRole="button"
            onPress={() => {
              const task = deleted;
              setDeleted(null);
              mutate((repo) => repo.restore(task));
            }}
          >
            <Text style={styles.undo}>GERİ AL</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={() => setEditing(null)}
          style={[styles.fab, { backgroundColor: theme.primary }]}
          accessibilityRole="button"
          accessibilityLabel="Yeni görev ekle"
        >
          <Text style={[styles.fabText, { color: theme.onPrimary }]}>+</Text>
        </Pressable>
      )}

      {editing !== undefined && (
        <TaskEditor
          key={editing?.id ?? 'new'}
          task={editing}
          theme={theme}
          onClose={() => setEditing(undefined)}
          onDelete={remove}
          onSave={(input) => {
            setEditing(undefined);
            if (!editing) setTab('active');
            mutate((repo) => (editing ? repo.update(editing.id, input) : repo.add(input)));
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  title: { fontSize: 28, fontWeight: '800' },
  panel: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, padding: 12, borderRadius: 14 },
  outline: { borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  tabs: { flexDirection: 'row', marginHorizontal: 16, marginTop: 8 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 3 },
  search: { marginHorizontal: 16, marginTop: 10, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 9 },
  list: { padding: 16, gap: 10, paddingBottom: 110 },
  empty: { textAlign: 'center', marginTop: 48, fontSize: 15 },
  clear: { alignItems: 'center', paddingVertical: 14 },
  fab: { position: 'absolute', right: 20, bottom: 28, width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', elevation: 5 },
  fabText: { fontSize: 32, lineHeight: 36 },
  snackbar: { position: 'absolute', left: 16, right: 16, bottom: 24, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 12 },
  snackText: { flex: 1, color: '#FFFFFF' },
  undo: { color: '#7FE3D6', fontWeight: '700' },
});
