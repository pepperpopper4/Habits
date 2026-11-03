import { deletePushSubscription, savePushSubscription } from './api';
import { supabase } from './supabase';
import { VAPID_PUBLIC_KEY } from './vapidPublic';

export type PushPlace = 'install' | 'unsupported' | 'ready';

export function pushPlace(input: { ios: boolean; standalone: boolean; canPush: boolean }): PushPlace {
  if (input.ios && !input.standalone) return 'install';
  if (!input.canPush) return 'unsupported';
  return 'ready';
}

export function applicationServerKey(publicKey = VAPID_PUBLIC_KEY): Uint8Array {
  const padding = '='.repeat((4 - (publicKey.length % 4)) % 4);
  const base64 = `${publicKey}${padding}`.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return bytes;
}

export function currentPushPlace(): PushPlace {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
  const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  return pushPlace({ ios, standalone, canPush });
}

export async function sendPush(body: { kind: 'check' | 'nudge'; trackId: string }) {
  try {
    await supabase.functions.invoke('notify', { body });
  } catch {
    // The check or nudge already saved. A missing sender can be deployed later.
  }
}

export async function enablePush() {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission;
  const registration = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, {
    scope: import.meta.env.BASE_URL,
  });
  await navigator.serviceWorker.ready;
  const existing = await registration.pushManager.getSubscription();
  let subscription = existing;
  if (!subscription) {
    try {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey() as BufferSource,
      });
    } catch (error) {
      if (error instanceof Error && /push service not available|registration failed/i.test(error.message)) {
        throw new Error('This browser can’t subscribe to notifications. On iPhone, open Habits from the Home Screen icon.');
      }
      throw error;
    }
  }
  const json = subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) {
    throw new Error('This phone did not return a subscription.');
  }
  await savePushSubscription(json.endpoint, json.keys.p256dh, json.keys.auth);
  return permission;
}

export async function disablePush() {
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  const endpoint = subscription?.endpoint;
  if (subscription) await subscription.unsubscribe();
  if (endpoint) await deletePushSubscription(endpoint);
}

export async function pushIsOn(): Promise<boolean> {
  if (!('serviceWorker' in navigator) || !('Notification' in window) || Notification.permission !== 'granted') return false;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  return Boolean(subscription);
}
