import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

function native(): boolean {
  return Capacitor.isNativePlatform();
}

/** Browsers that support it (Android) get a short buzz; iOS Safari ignores this. */
function buzz(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pattern);
  } catch {
    // No vibration on this device.
  }
}

export async function hapticLight() {
  if (!native()) return buzz(8);
  await Haptics.impact({ style: ImpactStyle.Light });
}

export async function hapticMedium() {
  if (!native()) return buzz(14);
  await Haptics.impact({ style: ImpactStyle.Medium });
}

export async function hapticHeavy() {
  if (!native()) return buzz(24);
  await Haptics.impact({ style: ImpactStyle.Heavy });
}

export async function hapticSelection() {
  if (!native()) return buzz(6);
  await Haptics.selectionChanged();
}

export async function hapticSuccess() {
  if (!native()) return buzz([10, 60, 16]);
  await Haptics.notification({ type: NotificationType.Success });
}

/** The week-won pattern: a rising run of taps that lands on a heavy one. */
export async function hapticCelebrate() {
  if (!native()) return buzz([8, 50, 10, 50, 14, 50, 30]);
  await Haptics.impact({ style: ImpactStyle.Light });
  await new Promise((resolve) => setTimeout(resolve, 90));
  await Haptics.impact({ style: ImpactStyle.Medium });
  await new Promise((resolve) => setTimeout(resolve, 90));
  await Haptics.impact({ style: ImpactStyle.Heavy });
  await new Promise((resolve) => setTimeout(resolve, 140));
  await Haptics.notification({ type: NotificationType.Success });
}
