import { useEffect, useState } from 'react';
import { messageFrom } from '../lib/api';
import { currentPushPlace, disablePush, enablePush, pushIsOn, type PushPlace } from '../lib/push';
import { Switch } from './Switch';

/** One switch row. When the phone can't take notifications yet, the row says why instead. */
export function Notifications() {
  const [place, setPlace] = useState<PushPlace | null>(null);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const next = currentPushPlace();
    setPlace(next);
    if (next !== 'ready' || !('Notification' in window)) return;
    setPermission(Notification.permission);
    void pushIsOn().then(setOn);
  }, []);

  async function change(next: boolean) {
    setBusy(true);
    setError(null);
    try {
      if (next) {
        const result = await enablePush();
        setPermission(result);
        setOn(result === 'granted');
      } else {
        await disablePush();
        setOn(false);
      }
    } catch (err) {
      setError(messageFrom(err));
    } finally {
      setBusy(false);
    }
  }

  if (!place) return null;

  const blocker =
    place === 'install'
      ? 'Add Habits to your Home Screen from Safari’s share menu, open it from that icon, then turn this on.'
      : place === 'unsupported'
        ? 'This browser can’t receive notifications.'
        : permission === 'denied'
          ? 'Blocked. Allow Habits in the phone’s settings.'
          : null;

  return (
    <>
      <div className="setting-row">
        <span className="setting-label">
          nudges & checks
          {blocker ? <span className="setting-note">{blocker}</span> : null}
        </span>
        {blocker ? null : (
          <Switch label="nudges and friends’ checks" on={on} disabled={busy} onChange={(next) => void change(next)} />
        )}
      </div>
      {error ? <p className="error">{error}</p> : null}
    </>
  );
}
