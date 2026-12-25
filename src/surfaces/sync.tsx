import { requestWidgetUpdate } from 'react-native-android-widget';
import { getRepository } from '../data/database';
import { updateNotification } from './notification';
import { renderTaskWidget, WIDGET_NAME } from './TaskWidget';

export const NOTIFICATION_SETTING = 'notification';

let queue: Promise<void> = Promise.resolve();

/**
 * Widget ve bildirimi veritabanıyla eşitler. Çağrılar sıraya girer,
 * böylece eski bir liste yenisinin üzerine yazamaz.
 */
export function syncSurfaces(): Promise<void> {
  queue = queue.then(async () => {
    const repo = await getRepository();
    const tasks = await repo.listActive();
    const enabled = (await repo.getSetting(NOTIFICATION_SETTING)) !== 'off';
    const results = await Promise.allSettled([
      requestWidgetUpdate({ widgetName: WIDGET_NAME, renderWidget: () => renderTaskWidget(tasks) }),
      updateNotification(tasks, enabled),
    ]);
    for (const r of results) if (r.status === 'rejected') console.warn(r.reason);
  }).catch((error) => console.warn(error));
  return queue;
}
