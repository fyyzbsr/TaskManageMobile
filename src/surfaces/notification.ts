import * as Notifications from 'expo-notifications';
import type { Task } from '../data/types';
import { buildSummary } from './summary';

const ID = 'gorev-ozeti';
const CHANNEL = 'ozet';
const CATEGORY_TASKS = 'ozet-gorevli';
const CATEGORY_EMPTY = 'ozet-bos';

export const ACTION_COMPLETE = 'tamamla';
export const ACTION_NEW = 'yeni';

// Bu olmadan uygulama açıkken gönderilen bildirim görünmez.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

let prepared = false;
async function prepare() {
  if (prepared) return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Kalıcı görev özeti',
    importance: Notifications.AndroidImportance.LOW, // sessiz, ekrana fırlamaz
    showBadge: false,
  });
  const action = (identifier: string, buttonTitle: string) => ({
    identifier,
    buttonTitle,
    options: { opensAppToForeground: true },
  });
  await Notifications.setNotificationCategoryAsync(CATEGORY_TASKS, [
    action(ACTION_COMPLETE, '✓ Tamamla'),
    action(ACTION_NEW, '+ Yeni görev'),
  ]);
  await Notifications.setNotificationCategoryAsync(CATEGORY_EMPTY, [action(ACTION_NEW, '+ Yeni görev')]);
  prepared = true;
}

export async function hasNotificationPermission(ask: boolean): Promise<boolean> {
  await prepare(); // Android 13+: izin penceresi için önce kanal gerekir
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !ask) return current.granted;
  return (await Notifications.requestPermissionsAsync()).granted;
}

export async function updateNotification(tasks: Task[], enabled: boolean): Promise<void> {
  if (!enabled) {
    await Notifications.dismissNotificationAsync(ID);
    return;
  }
  if (!(await hasNotificationPermission(false))) return;
  const { title, body, topId } = buildSummary(tasks);
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: {
      title,
      body,
      data: { topId },
      categoryIdentifier: topId === null ? CATEGORY_EMPTY : CATEGORY_TASKS,
      sticky: true,
      autoDismiss: false,
      color: '#0F766E',
    },
    trigger: { channelId: CHANNEL },
  });
}
