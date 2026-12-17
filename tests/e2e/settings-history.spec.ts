import { expect, test } from '@playwright/test';
import type { UserBackupBundle } from '../../src/domain/schemas/user.ts';

test('clearing reading and quiz history requires confirmation and preserves notes and bookmarks', async ({ page }) => {
  await page.goto('/settings');
  const backup = async (): Promise<UserBackupBundle> => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Xuất file sao lưu/ }).click(),
    ]);
    const chunks: Buffer[] = [];
    for await (const chunk of await download.createReadStream()) chunks.push(chunk);
    return JSON.parse(Buffer.concat(chunks).toString());
  };

  const seed = await backup();
  const updatedAt = seed.exportedAt;
  const lessonId = 'les-02-01';
  seed.preferences.preferredDomainIds = ['science'];
  seed.progress = [{
    lessonId, stage: 'read', lastLayer: 'quick', readCompleted: true, scrollRatio: 1, favorite: true, updatedAt,
  }];
  seed.quizAttempts = [{
    id: 'attempt-1', lessonId, questionId: 'question-1', skillTested: 'recall', isCorrect: true, answeredAt: updatedAt,
  }];
  seed.notes = [{ id: 'note-1', lessonId, noteText: 'Giữ lại ghi chú này.', createdAt: updatedAt, updatedAt }];
  seed.bookmarks = [{ id: lessonId, kind: 'lesson', updatedAt }];
  await page.locator('input[type=file]').setInputFiles({
    name: 'local.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(seed)),
  });
  await page.getByRole('button', { name: 'Xác nhận hợp nhất bản sao' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã khôi phục' })).toBeVisible();

  const clear = page.getByRole('button', { name: 'Xóa tiến độ đọc và lịch sử làm bài' });
  await clear.click();
  await expect(page.getByText(/Bạn sẽ mất tiến độ đọc/)).toBeVisible();
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Xác nhận xóa' })).toHaveCount(0);
  expect(await backup()).toMatchObject({
    progress: seed.progress, quizAttempts: seed.quizAttempts, preferences: { preferredDomainIds: ['science'] },
  });
  await clear.click();
  await page.getByRole('button', { name: 'Xác nhận xóa' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã xóa tiến độ đọc' })).toBeVisible();
  expect(await backup()).toMatchObject({
    progress: [], quizAttempts: [], preferences: { preferredDomainIds: [] }, notes: seed.notes, bookmarks: seed.bookmarks,
  });
});
