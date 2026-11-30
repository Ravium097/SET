import { isNativeApp } from './platform';

/** Keep the backup format identical across Safari and the iOS app. */
export async function saveBackupFile(data: unknown, filename: string): Promise<void> {
  const json = JSON.stringify(data, null, 2);
  if (isNativeApp()) {
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ]);
    const path = `backups/${crypto.randomUUID()}/${filename}`;
    const file = await Filesystem.writeFile({
      path, data: json, directory: Directory.Cache, encoding: Encoding.UTF8, recursive: true,
    });
    try {
      // iOS offers Save to Files as well as AirDrop and other destinations.
      await Share.share({ files: [file.uri] });
    } catch (error) {
      // Dismissing the share sheet is a normal user choice, not an export error.
      if (!(error instanceof Error && error.message === 'Share canceled')) throw error;
    } finally {
      // The share sheet has finished consuming the temporary backup.
      await Filesystem.rmdir({ path: path.slice(0, path.lastIndexOf('/')), directory: Directory.Cache, recursive: true }).catch(() => {});
    }
    return;
  }
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
