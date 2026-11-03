const PREFIX = 'habits-welcome:';

export function markWelcome(userId: string) {
  try {
    localStorage.setItem(`${PREFIX}${userId}`, 'pending');
  } catch {
    // The intro still shows for this visit if the caller keeps its own state.
  }
}

export function welcomePending(userId: string): boolean {
  try {
    return localStorage.getItem(`${PREFIX}${userId}`) === 'pending';
  } catch {
    return false;
  }
}

export function finishWelcome(userId: string) {
  try {
    localStorage.setItem(`${PREFIX}${userId}`, 'done');
  } catch {
    // Closing the intro still continues into the app.
  }
}
