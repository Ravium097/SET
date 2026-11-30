// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { UpdateControl } from '../components/pwa/UpdateControl';
import { saveBackupFile } from '../services/backupFile';
import { isIOSStandalone } from '../services/themeSync';

const mocks = vi.hoisted(() => ({
  native: vi.fn(() => true),
  write: vi.fn(), share: vi.fn(), remove: vi.fn(),
}));
vi.mock('../services/platform', () => ({ isNativeApp: mocks.native }));
vi.mock('@capacitor/filesystem', () => ({
  Filesystem: { writeFile: mocks.write, rmdir: mocks.remove },
  Directory: { Cache: 'CACHE' }, Encoding: { UTF8: 'utf8' },
}));
vi.mock('@capacitor/share', () => ({ Share: { share: mocks.share } }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.native.mockReturnValue(true);
  mocks.write.mockResolvedValue({ uri: 'file:///cache/BASE-backup.json' });
  mocks.share.mockResolvedValue({});
  mocks.remove.mockResolvedValue(undefined);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllEnvs(); });

it('never registers a web service worker in the native app', () => {
  vi.stubEnv('DEV', false);
  const register = vi.fn();
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { register } });
  render(<UpdateControl />);
  expect(register).not.toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: 'Auf Updates prüfen' })).toBeNull();
  expect(screen.getByText('iOS-App · Updates werden über Xcode installiert.')).toBeTruthy();
  expect(isIOSStandalone()).toBe(false);
});

it('shares the complete compatible JSON backup, then removes its temporary copy', async () => {
  const backup = { schemaVersion: 2, workouts: [{ id: 'saved' }], nutrition: [{ id: 'archived' }] };
  await saveBackupFile(backup, 'BASE-backup.json');
  expect(mocks.write).toHaveBeenCalledWith(expect.objectContaining({
    data: JSON.stringify(backup, null, 2), directory: 'CACHE', encoding: 'utf8',
    path: expect.stringMatching(/^backups\/.+\/BASE-backup.json$/),
  }));
  expect(mocks.share).toHaveBeenCalledWith({ files: ['file:///cache/BASE-backup.json'] });
  expect(mocks.remove).toHaveBeenCalledOnce();
  expect(mocks.share.mock.invocationCallOrder[0]).toBeLessThan(mocks.remove.mock.invocationCallOrder[0]);
});

it('cleans up the temporary backup even if sharing fails', async () => {
  mocks.share.mockRejectedValueOnce(new Error('Sharing failed'));
  await expect(saveBackupFile({}, 'BASE-backup.json')).rejects.toThrow('Sharing failed');
  expect(mocks.remove).toHaveBeenCalledOnce();
});

it('allows dismissing the share sheet without an error and removes its temporary file', async () => {
  mocks.share.mockRejectedValueOnce(new Error('Share canceled'));
  await expect(saveBackupFile({}, 'BASE-backup.json')).resolves.toBeUndefined();
  expect(mocks.remove).toHaveBeenCalledOnce();
});

it('keeps browser backup downloads without calling native plugins', async () => {
  mocks.native.mockReturnValue(false);
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:backup') });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
  vi.useFakeTimers();
  try {
    await saveBackupFile({ workouts: [] }, 'BASE-backup.json');
    expect(click).toHaveBeenCalledOnce();
    expect(mocks.write).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:backup');
  } finally { vi.useRealTimers(); }
});
