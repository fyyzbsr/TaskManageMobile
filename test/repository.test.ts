import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { createRepository, migrate, type Db } from '../src/data/repository';
import { buildSummary } from '../src/surfaces/summary';

async function setup() {
  const sqlite = new DatabaseSync(':memory:');
  const db: Db = {
    execAsync: async (sql) => sqlite.exec(sql),
    runAsync: async (sql, params) => sqlite.prepare(sql).run(...params),
    getAllAsync: async <T>(sql: string, params: (string | number | null)[]) => sqlite.prepare(sql).all(...params) as T[],
  };
  await migrate(db);
  await migrate(db); // ikinci açılış zarar vermemeli
  return createRepository(db);
}

const titles = async (list: Promise<{ title: string }[]>) => (await list).map((t) => t.title);
const input = (title: string, priority: 0 | 1 | 2 | 3 = 1) => ({ title, note: '', priority });

test('önceliğe, sonra eklenme sırasına göre listeler', async () => {
  const repo = await setup();
  await repo.add(input('normal 1'));
  await repo.add(input('acil', 3));
  await repo.add(input('normal 2'));
  await repo.add(input('   '));
  assert.deepEqual(await titles(repo.listActive()), ['acil', 'normal 1', 'normal 2']);
});

test('taşıma yalnızca aynı öncelik grubunda çalışır', async () => {
  const repo = await setup();
  await repo.add(input('acil', 3));
  await repo.add(input('a'));
  await repo.add(input('b'));
  const [, a, b] = await repo.listActive();
  await repo.move(b.id, 'up');
  assert.deepEqual(await titles(repo.listActive()), ['acil', 'b', 'a']);
  await repo.move(b.id, 'up'); // üstünde farklı öncelik var
  await repo.move(a.id, 'down'); // en altta
  assert.deepEqual(await titles(repo.listActive()), ['acil', 'b', 'a']);
});

test('önceliği değişen görev yeni grubun sonuna gider', async () => {
  const repo = await setup();
  await repo.add(input('a'));
  await repo.add(input('b', 3));
  const a = (await repo.listActive())[1];
  await repo.update(a.id, input('a', 3));
  assert.deepEqual(await titles(repo.listActive()), ['b', 'a']);
});

test('tamamla, sil, geri al, temizle', async () => {
  const repo = await setup();
  await repo.add(input("Ali'nin işi"));
  const [task] = await repo.listActive();
  await repo.setDone(task.id, true);
  assert.equal((await repo.listActive()).length, 0);
  const [finished] = await repo.listDone();
  await repo.remove(task.id);
  await repo.restore(finished);
  assert.deepEqual(await repo.listDone(), [finished]);
  await repo.clearDone();
  assert.equal((await repo.listDone()).length, 0);
});

test('ayarlar kalıcıdır ve güncellenir', async () => {
  const repo = await setup();
  assert.equal(await repo.getSetting('notification'), null);
  await repo.setSetting('notification', 'on');
  await repo.setSetting('notification', 'off');
  assert.equal(await repo.getSetting('notification'), 'off');
});

test('bildirim özeti en önemli görevi başa koyar ve fazlasını sayar', async () => {
  const repo = await setup();
  assert.equal(buildSummary([]).topId, null);
  for (let i = 1; i <= 8; i++) await repo.add(input(`g${i}`));
  await repo.add(input('acil', 3));
  const summary = buildSummary(await repo.listActive());
  assert.match(summary.title, /acil$/);
  assert.equal(summary.body.split('\n').length, 5);
  assert.match(summary.body, /\+4 görev daha$/);
});
