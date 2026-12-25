export type Priority = 0 | 1 | 2 | 3;

export interface Task {
  id: number;
  title: string;
  note: string;
  priority: Priority;
  position: number;
  done: boolean;
  createdAt: number;
  completedAt: number | null;
}

export interface TaskInput {
  title: string;
  note: string;
  priority: Priority;
}

/** Büyük sayı = daha önemli. */
export const PRIORITIES: { value: Priority; label: string; color: `#${string}`; mark: string }[] = [
  { value: 3, label: 'Acil', color: '#D64545', mark: '🔴' },
  { value: 2, label: 'Yüksek', color: '#E08A1E', mark: '🟠' },
  { value: 1, label: 'Normal', color: '#2F7DD1', mark: '🔵' },
  { value: 0, label: 'Düşük', color: '#7A8794', mark: '⚪' },
];

export const priorityOf = (value: Priority) => PRIORITIES.find((p) => p.value === value)!;
