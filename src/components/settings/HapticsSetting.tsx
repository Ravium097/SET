import { useState } from 'react';
import { db } from '../../data';
import { tr } from '../../i18n/runtime';
import { configureHaptics, haptic } from '../../services/haptics';

export function HapticsSetting({ enabled }: { enabled: boolean }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  return <article><h2>{tr('Haptisches Feedback')}</h2>
    <label><input type="checkbox" checked={enabled} disabled={busy} onChange={async event => {
      const next = event.target.checked;
      setBusy(true);
      try {
        const saved = await db.settings.update('settings', { haptics: next });
        if (!saved) throw new Error('Settings missing');
        configureHaptics(next);
        setMessage('');
        if (next) void haptic('selection');
      } catch { setMessage('Haptik konnte nicht gespeichert werden.'); void haptic('error'); }
      finally { setBusy(false); }
    }}/>{' '}{tr('Haptisches Feedback aktivieren')}</label>
    <p>{tr('Dezente Rückmeldung bei Auswahl, Sätzen und Timern. Nur in der nativen App auf unterstützten Geräten.')}</p>
    {message && <p role="alert">{tr(message)}</p>}
  </article>;
}
