import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { getRepository } from './data/database';
import type { Repository } from './data/repository';
import type { Task } from './data/types';
import { hasNotificationPermission } from './surfaces/notification';
import { NOTIFICATION_SETTING, syncSurfaces } from './surfaces/sync';

export function useTasks() {
  const [active, setActive] = useState<Task[]>([]);
  const [done, setDone] = useState<Task[]>([]);
  const [notificationOn, setNotificationOn] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const repo = await getRepository();
      const [a, d, setting, granted] = await Promise.all([
        repo.listActive(),
        repo.listDone(),
        repo.getSetting(NOTIFICATION_SETTING),
        hasNotificationPermission(false),
      ]);
      setActive(a);
      setDone(d);
      setNotificationOn(setting !== 'off' && granted);
      setReady(true);
      setError(null);
    } catch (e) {
      setError(String(e));
    }
  }, []);

  /** Her değişiklik: veritabanına yaz, ekranı yenile, widget ve bildirimi eşitle. */
  const mutate = useCallback(
    async (change: (repo: Repository) => Promise<void>) => {
      try {
        await change(await getRepository());
        await reload();
        await syncSurfaces();
      } catch (e) {
        setError(String(e));
      }
    },
    [reload],
  );

  useEffect(() => {
    (async () => {
      // İlk açılışta bildirim izni istenir.
      await hasNotificationPermission(true).catch(() => false);
      await reload();
      await syncSurfaces();
    })();
    // Widget'tan yapılan değişiklikleri uygulamaya dönünce al.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') reload().then(syncSurfaces);
    });
    return () => subscription.remove();
  }, [reload]);

  const toggleNotification = useCallback(
    async (on: boolean) => {
      const granted = on ? await hasNotificationPermission(true) : true;
      await mutate((repo) => repo.setSetting(NOTIFICATION_SETTING, on ? 'on' : 'off'));
      return granted;
    },
    [mutate],
  );

  return { active, done, notificationOn, ready, error, mutate, toggleNotification };
}
