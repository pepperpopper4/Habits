import { useEffect, useState } from 'react';
import { messageFrom } from '../lib/api';
import { currentPushPlace, disablePush, enablePush, pushIsOn, type PushPlace } from '../lib/push';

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

  async function turnOn() {
    setBusy(true);
    setError(null);
    try {
      const next = await enablePush();
      setPermission(next);
      setOn(next === 'granted');
    } catch (err) {
      setError(messageFrom(err));
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    setError(null);
    try {
      await disablePush();
      setOn(false);
    } catch (err) {
      setError(messageFrom(err));
    } finally {
      setBusy(false);
    }
  }

  if (!place) return null;

  const copy =
    place === 'install'
      ? 'Add Habits to your Home Screen from Safari’s share menu, open it from that icon, then turn notifications on here.'
      : place === 'unsupported'
        ? 'This browser can’t receive notifications.'
        : permission === 'denied'
          ? 'Notifications are blocked. Allow Habits in the phone’s settings, then open it from the Home Screen icon.'
          : on
            ? 'This phone can get a nudge, or a friend’s public check, while Habits is closed.'
            : 'Turn these on to get a nudge, or a friend’s public check, while Habits is closed. Private checks stay on the board.';

  return (
    <section className="notify">
      <h2>notifications</h2>
      <p className="help">{copy}</p>
      {place === 'ready' && permission !== 'denied' && !on ? (
        <button type="button" className="button" disabled={busy} onClick={() => void turnOn()}>
          turn on notifications
        </button>
      ) : null}
      {on ? (
        <button type="button" className="button" disabled={busy} onClick={() => void turnOff()}>
          turn off
        </button>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
    </section>
  );
}
