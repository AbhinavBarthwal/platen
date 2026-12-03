import { beforeEach, describe, expect, it } from 'vitest';
import {
  createPageRecord,
  deletePageRecord,
  derivePageDisplayTitle,
  loadAllPages,
  normalizePageRecord,
  savePageRecord,
} from '../../src/lib/storage';
import { DEFAULT_PAGE_SETTINGS } from '../../src/types/page';

describe('storage utilities', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates and normalizes page schema cleanly for future migration', () => {
    const page = createPageRecord({
      title: 'Morning notes',
      text: 'Fresh ribbon today.',
      settings: { paperColor: 'lilac', strictMode: true },
    });

    expect(page.id).toBeTruthy();
    expect(page.title).toBe('Morning notes');
    expect(page.text).toBe('Fresh ribbon today.');
    expect(page.createdAt).toBeTypeOf('number');
    expect(page.updatedAt).toBeTypeOf('number');
    expect(page.settings).toEqual({
      ...DEFAULT_PAGE_SETTINGS,
      paperColor: 'lilac',
      strictMode: true,
    });

    const migrated = normalizePageRecord({ id: 'legacy-1', text: 'Hi' });
    expect(migrated.title).toBe('Untitled page');
    expect(migrated.settings).toEqual(DEFAULT_PAGE_SETTINGS);
  });

  it('derives display titles from explicit title or first non-empty line', () => {
    const untitledEmpty = createPageRecord();
    expect(derivePageDisplayTitle(untitledEmpty)).toBe('Untitled page');

    const untitledWithText = createPageRecord({
      text: '\n  Rain on the tin roof\nSecond line',
    });
    expect(derivePageDisplayTitle(untitledWithText)).toBe('Rain on the tin roof');

    const titled = createPageRecord({
      title: 'Chapter 1',
      text: 'Something else',
    });
    expect(derivePageDisplayTitle(titled)).toBe('Chapter 1');
  });

  it('saves, loads sorted pages, and deletes cleanly via localStorage fallback when IDB is absent', async () => {
    const p1 = createPageRecord({ title: 'Older', text: 'One' });
    p1.updatedAt = 1000;
    const p2 = createPageRecord({ title: 'Newer', text: 'Two' });
    p2.updatedAt = 2000;

    await savePageRecord(p1);
    await savePageRecord(p2);

    const loaded = await loadAllPages();
    expect(loaded.map((p) => p.title)).toEqual(['Newer', 'Older']);

    await deletePageRecord(p1.id);
    const afterDelete = await loadAllPages();
    expect(afterDelete.map((p) => p.title)).toEqual(['Newer']);
  });
});
