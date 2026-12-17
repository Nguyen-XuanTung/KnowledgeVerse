import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import type { UserBackupBundle } from '../../src/domain/schemas/user.ts';
import type { SyncMutation, SyncVersion } from '../../src/domain/sync/syncProtocol.ts';

test.use({ serviceWorkers: 'block' });

const DATE = '2026-12-04T09:00:00.000Z';
const open = async (page: Page) => {
  const summary = page.locator('summary').filter({ hasText: 'Đồng bộ đám mây' });
  if (await summary.locator('..').getAttribute('open') === null) await summary.click();
};

async function login(page: Page, username: string) {
  await open(page);
  await page.getByLabel('Tên đăng nhập').fill(username);
  await page.getByLabel('Mật khẩu').fill('test-only');
  await page.getByRole('button', { name: 'Đăng nhập tài khoản' }).click();
  await expect(page.getByText('Hồ sơ đang mở:')).toContainText(username);
}

async function logout(page: Page) {
  await open(page);
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page.getByText('Hồ sơ đang mở:')).toContainText('Khách');
}

async function backup(page: Page): Promise<UserBackupBundle> {
  const [download] = await Promise.all([
    page.waitForEvent('download'), page.getByRole('button', { name: /Xuất file sao lưu/ }).click(),
  ]);
  const chunks: Buffer[] = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString());
}

function userNote(id: string, noteText: string) {
  return { id, noteText, lessonId: 'les-02-01', createdAt: DATE, updatedAt: DATE };
}

async function selectBackup(page: Page, data: UserBackupBundle) {
  await page.locator('input[type=file]').setInputFiles({
    name: 'knowledgeverse-backup-2026-12-04.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(page.getByRole('region', { name: 'Xác nhận khôi phục' })).toBeVisible();
}

async function restore(page: Page, data: UserBackupBundle) {
  await selectBackup(page, data);
  await page.getByRole('button', { name: 'Xác nhận hợp nhất bản sao' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã khôi phục' })).toBeVisible();
}

async function mockCloud(context: BrowserContext) {
  let username = '';
  let interceptor: ((ops: SyncMutation[]) => Promise<boolean> | boolean) | undefined;
  const writes: Array<{ username: string; ops: SyncMutation[] }> = [];
  const versions = new Map<string, Map<string, SyncVersion>>();
  const receipts = new Map<string, number>();
  await context.route('**/api/**', async route => {
    const req = route.request();
    const path = new URL(req.url()).pathname;
    if (path.endsWith('/auth/login')) username = req.postDataJSON().username;
    if (path.endsWith('/auth/logout')) {
      username = '';
      return route.fulfill({ json: { ok: true } });
    }
    const user = { id: `uid-${username}`, username, displayName: 'Bạn đọc' };
    if (path.includes('/auth/')) {
      return route.fulfill({
        json: { cloudConfigured: true, authenticated: Boolean(username), user, csrfToken: `test-${username}` },
      });
    }
    if (path !== '/api/v2/sync/items') return route.abort();
    if (req.headers()['x-csrf-token'] !== `test-${username}`) return route.fulfill({ status: 403 });
    const current = versions.get(username) ?? new Map<string, SyncVersion>();
    versions.set(username, current);
    const userId = user.id;
    if (req.method() === 'GET') {
      return route.fulfill({ json: { userId, items: Array.from(current.values()), nextAfter: null } });
    }
    const ops = (req.postDataJSON() as { items: SyncMutation[] }).items;
    writes.push({ username, ops });
    const results = ops.map(op => {
      const receipt = `${username}:${op.mutationId}`;
      const previous = current.get(op.itemKey);
      let acceptedRevision = receipts.get(receipt) ?? null;
      if (acceptedRevision === null && (previous?.revision ?? 0) === op.baseRevision) {
        acceptedRevision = op.baseRevision + 1;
        receipts.set(receipt, acceptedRevision);
        current.set(op.itemKey, {
          itemKey: op.itemKey, itemType: op.itemType, payloadJson: op.payloadJson, deleted: op.deleted, revision: acceptedRevision,
        });
      }
      return { mutationId: op.mutationId, acceptedRevision, current: current.get(op.itemKey) };
    });
    if (await interceptor?.(ops)) return route.abort('failed');
    return route.fulfill({ json: { userId, results } });
  });
  return {
    writes, versions,
    intercept: (action: typeof interceptor) => { interceptor = action; },
  };
}

async function seedLegacy(page: Page, owner: string | null) {
  await page.evaluate(async ({ owner, date }) => {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open('knowledgeverse_local_v1', 20);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('preferences', { keyPath: 'key' });
        request.result.createObjectStore('notes', { keyPath: 'id' });
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction(['preferences', 'notes'], 'readwrite');
        if (owner) tx.objectStore('preferences').put({ key: 'cloud-owner', userId: owner });
        tx.objectStore('notes').put({
          id: 'note-legacy', lessonId: 'les-02-01', noteText: 'Bản cũ phải còn nguyên.', createdAt: date, updatedAt: date,
        });
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error); };
      };
    });
  }, { owner, date: DATE });
}

test('keeps guest, A and B separate across tabs and recovers a marked legacy store only for its owner', async ({ page, context }) => {
  const cloud = await mockCloud(context);
  await page.goto('/settings');
  const guest = await backup(page);
  guest.notes = [userNote('note-guest', 'Bản riêng của khách.')];
  await restore(page, guest);
  await seedLegacy(page, 'uid-lan');

  await login(page, 'lan');
  expect(cloud.writes).toHaveLength(0);
  expect((await backup(page)).notes).toMatchObject([{ id: 'note-legacy' }]);
  const other = await context.newPage();
  await other.goto('/settings');
  await expect(other.getByText('Hồ sơ đang mở:')).toContainText('lan');

  await logout(page);
  await expect(other.getByText('Hồ sơ đang mở:')).toContainText('Khách');
  expect((await backup(other)).notes).toMatchObject([{ id: 'note-guest' }]);
  await login(page, 'binh');
  await expect(other.getByText('Hồ sơ đang mở:')).toContainText('binh');
  expect((await backup(other)).notes).toEqual([]);
  await open(page);
  await page.getByRole('button', { name: 'Bật đồng bộ' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã gửi' })).toBeVisible();
  expect(cloud.writes).toHaveLength(0);
  await logout(page);

  await login(page, 'lan');
  expect((await backup(page)).notes).toHaveLength(1);
  await open(page);
  await page.getByRole('button', { name: 'Bật đồng bộ' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã gửi' })).toBeVisible();
  expect(cloud.writes.flatMap(w => w.ops).map(op => op.itemKey)).toEqual(['note:note-legacy']);
  expect(cloud.writes[0]?.username).toBe('lan');
  await page.reload();
  expect((await backup(page)).notes).toHaveLength(1);
  expect(cloud.writes).toHaveLength(1);
});

test('leaves unmarked 2.0 data untouched and imports a portable backup only into the confirmed profile', async ({ page, context }) => {
  const cloud = await mockCloud(context);
  await page.goto('/settings');
  await seedLegacy(page, null);
  await page.reload();
  await expect(page.getByText(/không xác minh được chủ hồ sơ/i)).toBeVisible();
  expect((await backup(page)).notes).toEqual([]);

  // The 2.0 export in 8ed65e17 uses backupVersion 1.1.0 and carries no account ID.
  const exportedV2: UserBackupBundle = {
    backupVersion: '1.1.0', exportedAt: DATE,
    preferences: {
      theme: 'system', fontSize: 'md', srsEnabled: false, dailyMinutes: 15,
      preferredDomainIds: [], mutedTopicIds: [], boostedTopicIds: [], updatedAt: DATE,
    },
    notes: [userNote('note-legacy', 'Bản cũ phải còn nguyên.')],
    progress: [{ lessonId: 'les-02-01', stage: 'read', readCompleted: true, lastLayer: 'quick', scrollRatio: 1, updatedAt: DATE }],
    bookmarks: [{ kind: 'lesson', id: 'les-02-01', updatedAt: DATE }],
    collections: [], srsCards: [], watchLaterVideoIds: [], watchedVideoIds: [], quizAttempts: [], audioStates: [],
  };
  const preview = page.getByRole('region', { name: 'Xác nhận khôi phục' });
  await login(page, 'binh');
  expect((await backup(page)).notes).toEqual([]);
  await selectBackup(page, exportedV2);
  await expect(preview.getByText('binh', { exact: true })).toBeVisible();
  await expect(preview).not.toContainText(exportedV2.notes[0]!.noteText);
  await page.getByRole('button', { name: 'Hủy khôi phục' }).click();
  expect((await backup(page)).notes).toEqual([]);

  // Switch accounts from another tab with an unconfirmed restore still staged.
  await selectBackup(page, exportedV2);
  const other = await context.newPage();
  await other.goto('/settings');
  await logout(other);
  await login(other, 'lan');
  await expect(page.getByText('Hồ sơ đang mở:')).toContainText('lan');
  await expect(preview).toHaveCount(0);
  expect((await backup(page)).notes).toEqual([]);

  await open(page);
  await page.getByRole('button', { name: 'Bật đồng bộ' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã gửi' })).toBeVisible();
  await selectBackup(page, exportedV2);
  await expect(preview.getByText('lan', { exact: true })).toBeVisible();
  await expect(preview).toContainText(/1 tiến độ,\s*1 ghi chú và 1 dấu trang/);
  expect((await backup(page)).notes).toEqual([]);
  await page.getByRole('button', { name: 'Xác nhận hợp nhất bản sao' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đồng bộ đang tạm dừng' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bật đồng bộ' })).toBeVisible();
  expect(await backup(page)).toMatchObject({
    notes: exportedV2.notes, progress: exportedV2.progress, bookmarks: exportedV2.bookmarks,
  });
  await page.reload();
  expect(cloud.writes).toHaveLength(0);
  const oldText = await page.evaluate(() => new Promise<string>((resolve, reject) => {
    const r = indexedDB.open('knowledgeverse_local_v1');
    r.onerror = () => reject(r.error);
    r.onsuccess = () => {
      const db = r.result;
      const request = db.transaction('notes', 'readonly').objectStore('notes').get('note-legacy');
      request.onsuccess = () => { resolve(request.result.noteText); db.close(); };
      request.onerror = () => { reject(request.error); db.close(); };
    };
  }));
  expect(oldText).toBe(exportedV2.notes[0]!.noteText);

  await logout(page);
  expect((await backup(page)).notes).toEqual([]);
  await login(page, 'binh');
  expect((await backup(page)).notes).toEqual([]);
});

test('retries the same upload after a lost acknowledgement without overwriting a newer local edit', async ({ page, context }) => {
  const cloud = await mockCloud(context);
  await page.goto('/settings');
  await login(page, 'lan');
  const seed = await backup(page);
  seed.notes = [{ ...userNote('note-race', 'Bản đầu.'), lessonId: 'st-106' }];
  seed.collections.push({
    id: 'col-large', title: 'Tuyển tập nhiều bài', isDefault: false, updatedAt: DATE,
    lessonIds: Array.from({ length: 650 }, (_, i) => `bai-viet-da-luu-trong-bo-suu-tap-${i}`),
    questionIds: [], videoIds: [],
  });
  await restore(page, seed);

  const editor = await context.newPage();
  await editor.goto('/story/chuyen-lan-xuong-day-vuc-mariana');
  await expect(editor.getByText('Bản đầu.', { exact: true })).toBeVisible();
  let markArrival!: () => void;
  let release!: () => void;
  const arrived = new Promise<void>(resolve => { markArrival = resolve; });
  const resume = new Promise<void>(resolve => { release = resolve; });
  cloud.intercept(async () => {
    cloud.intercept(undefined);
    markArrival();
    await resume;
    return true;
  });
  await open(page);
  await page.getByRole('button', { name: 'Bật đồng bộ' }).click();
  try {
    await arrived;
    await editor.getByRole('button', { name: 'Sửa', exact: true }).click();
    await editor.locator('.editorial-row input[type=text]').fill('Bản sửa trong lúc gửi.');
    await editor.getByRole('button', { name: 'Lưu lại', exact: true }).click();
    await expect(editor.getByText('Bản sửa trong lúc gửi.', { exact: true })).toBeVisible();
  } finally {
    release();
  }
  await expect(page.getByRole('status').filter({ hasText: 'Chưa gửi được thay đổi' })).toBeVisible();
  await page.getByRole('button', { name: 'Đồng bộ ngay' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã gửi' })).toBeVisible();
  const noteWrites = cloud.writes.flatMap(write => write.ops.filter(item => item.itemKey === 'note:note-race'));
  expect(noteWrites[1]).toEqual(noteWrites[0]);
  expect(noteWrites.at(-1)).toMatchObject({ baseRevision: 1 });
  expect(cloud.versions.get('lan')?.get('note:note-race')?.payloadJson).toContain('Bản sửa trong lúc gửi.');
  await editor.goto('/settings');
  const kept = await backup(editor);
  expect(kept.notes[0]?.noteText).toContain('Bản sửa trong lúc gửi.');
  expect(kept.collections.find(col => col.id === 'col-large')?.lessonIds).toHaveLength(650);
  await expect(page.getByText(/mục chưa gửi được vì vượt giới hạn/i)).toBeVisible();

  await editor.goto('/library');
  await editor.getByRole('button', { name: /^Ghi chú \(/ }).click();
  await editor.getByRole('button', { name: 'Xóa ghi chú' }).click();
  await expect(editor.getByText('Bản sửa trong lúc gửi.', { exact: false })).not.toBeVisible();
  await page.getByRole('button', { name: 'Đồng bộ ngay' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã gửi' })).toBeVisible();
  expect(cloud.versions.get('lan')?.get('note:note-race')).toMatchObject({ deleted: true, payloadJson: 'null' });
  expect((await backup(page)).notes).toEqual([]);
});

test('still opens the public reader when the bound account store cannot be opened', async ({ page, context }) => {
  await mockCloud(context);
  await page.goto('/settings');
  await login(page, 'lan');
  await page.addInitScript(() => {
    const realOpen = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (name: string, version?: number) {
      if (name.startsWith('knowledgeverse_account_v3_')) throw new DOMException('Test storage unavailable', 'SecurityError');
      return version === undefined ? realOpen.call(this, name) : realOpen.call(this, name, version);
    };
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Mỗi ngày, hiểu thêm một chút/ })).toBeVisible();
  await expect(page.getByText(/không cho lưu tiến độ/)).toBeVisible();
});
