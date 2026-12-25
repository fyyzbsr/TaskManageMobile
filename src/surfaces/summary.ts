import { priorityOf, type Task } from '../data/types';

export const NOTIFICATION_LINES = 5;

/** Bildirimin metni. `tasks` öncelik sırasında gelmelidir. */
export function buildSummary(tasks: Task[]): { title: string; body: string; topId: number | null } {
  if (tasks.length === 0) {
    return { title: 'Görev Vakti', body: 'Bekleyen görev yok 🎉', topId: null };
  }
  const [top, ...rest] = tasks;
  const lines = rest.slice(0, NOTIFICATION_LINES - 1).map((t) => `${priorityOf(t.priority).mark} ${t.title}`);
  const hidden = tasks.length - 1 - lines.length;
  if (hidden > 0) lines.push(`+${hidden} görev daha`);
  return {
    title: `${priorityOf(top.priority).mark} ${top.title}`,
    body: lines.length ? lines.join('\n') : 'Sırada başka görev yok',
    topId: top.id,
  };
}
