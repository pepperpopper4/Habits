import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  deleteAccount,
  ensureProfile,
  fetchOwned,
  friendRequests,
  friendSuggestions,
  messageFrom,
  requestFriend,
  respondFriend,
  updateProfile,
  updateTrack,
} from '../lib/api';
import { todayKey } from '../lib/dates';
import { hapticMedium } from '../lib/haptics';
import type { MonthBoard } from '../lib/month';
import { supabase } from '../lib/supabase';
import type { FriendCard, FriendRequest, Membership, Track } from '../types';
import { MonthTracker } from './MonthTracker';
import { Notifications } from './Notifications';
import { Switch } from './Switch';

type Props = {
  memberships: Membership[];
  email: string | null;
  onSignOut: () => void;
  onAccountDeleted: () => void;
};

export function ProfileScreen({ memberships, email, onSignOut, onAccountDeleted }: Props) {
  const [name, setName] = useState('');
  const [savedName, setSavedName] = useState('');
  const [suggestions, setSuggestions] = useState<FriendCard[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [boards, setBoards] = useState<MonthBoard[]>([]);
  const [mine, setMine] = useState<Track[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [nextEmail, setNextEmail] = useState('');
  const [emailNote, setEmailNote] = useState<string | null>(null);

  const today = useMemo(
    () =>
      memberships.reduce((latest, membership) => {
        const key = todayKey(membership.pair.timezone);
        return key > latest ? key : latest;
      }, todayKey(Intl.DateTimeFormat().resolvedOptions().timeZone)),
    [memberships],
  );

  async function loadFriends() {
    const [nextSuggestions, nextRequests] = await Promise.all([friendSuggestions(), friendRequests()]);
    setSuggestions(nextSuggestions);
    setRequests(nextRequests.filter((request) => request.status === 'pending'));
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const profile = await ensureProfile();
        if (cancelled) return;
        if (profile) {
          setName(profile.display_name);
          setSavedName(profile.display_name);
        }
      } catch (err) {
        if (!cancelled) setError(messageFrom(err));
      }
      try {
        if (!cancelled) await loadFriends();
      } catch (err) {
        if (!cancelled) setError(messageFrom(err));
      }
      try {
        const owned = await fetchOwned(memberships.map((membership) => membership.pair.id));
        if (cancelled) return;
        const ownerIds = new Set(memberships.map((membership) => membership.participant.id));
        setMine(owned.tracks.filter((track) => ownerIds.has(track.owner_id)));
        setBoards(
          memberships.map((membership) => ({
            ownerId: membership.participant.id,
            tracks: owned.tracks.filter((track) => track.pair_id === membership.pair.id),
            checks: owned.checks.filter((check) => check.pair_id === membership.pair.id),
          })),
        );
      } catch (err) {
        if (!cancelled) setError(messageFrom(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [memberships]);

  const incoming = useMemo(() => requests.filter((request) => request.direction === 'incoming'), [requests]);
  const outgoing = useMemo(() => requests.filter((request) => request.direction === 'outgoing'), [requests]);
  const sharing = mine.length > 0 && mine.every((track) => track.visibility === 'public');

  async function saveName(event?: FormEvent) {
    event?.preventDefault();
    const clean = name.trim();
    if (!clean || clean === savedName) {
      setName(savedName);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updateProfile(clean);
      setSavedName(clean);
      setName(clean);
    } catch (err) {
      setError(messageFrom(err));
    } finally {
      setBusy(false);
    }
  }

  async function saveEmail(event: FormEvent) {
    event.preventDefault();
    const clean = nextEmail.trim();
    if (!clean || clean === email) {
      setEmailOpen(false);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { error: authError } = await supabase.auth.updateUser({ email: clean });
      if (authError) throw authError;
      setEmailOpen(false);
      setEmailNote('Check your inbox to confirm.');
    } catch (err) {
      setError(messageFrom(err));
    } finally {
      setBusy(false);
    }
  }

  async function share(next: boolean) {
    setBusy(true);
    setError(null);
    const visibility = next ? 'public' : 'private';
    try {
      await Promise.all(
        mine
          .filter((track) => track.visibility !== visibility)
          .map((track) =>
            updateTrack(track.id, {
              name: track.name,
              kind: track.kind,
              gain: track.gain,
              loss: track.loss,
              weekdays: track.weekdays || 127,
              visibility,
            }),
          ),
      );
      setMine((current) => current.map((track) => ({ ...track, visibility })));
    } catch (err) {
      setError(messageFrom(err));
    } finally {
      setBusy(false);
    }
  }

  async function addFriend(userId: string) {
    setBusy(true);
    setError(null);
    try {
      await requestFriend(userId);
      await loadFriends();
    } catch (err) {
      setError(messageFrom(err));
    } finally {
      setBusy(false);
    }
  }

  async function answer(id: string, accept: boolean) {
    setBusy(true);
    setError(null);
    try {
      await respondFriend(id, accept);
      await loadFriends();
    } catch (err) {
      setError(messageFrom(err));
    } finally {
      setBusy(false);
    }
  }

  async function removeAccount() {
    setBusy(true);
    setError(null);
    try {
      await hapticMedium();
      await deleteAccount();
      onAccountDeleted();
    } catch (err) {
      setError(messageFrom(err));
      setBusy(false);
    }
  }

  const initial = (name.trim() || savedName || '·').charAt(0).toLowerCase();

  return (
    <main className="shell with-tabs profile">
      <section className="card you" aria-label="you">
        <form className="you-head" onSubmit={(event) => void saveName(event)}>
          <span className="you-avatar" aria-hidden="true">
            {initial}
          </span>
          <label className="you-name">
            <span className="sr-only">Name friends see</span>
            <input
              value={name}
              maxLength={32}
              placeholder="your name"
              autoComplete="nickname"
              enterKeyHint="done"
              disabled={busy}
              onChange={(event) => setName(event.target.value)}
              onBlur={() => void saveName()}
            />
          </label>
        </form>
        <div className="you-email">
          {emailOpen ? (
            <form className="email-form" onSubmit={(event) => void saveEmail(event)}>
              <label className="field">
                <span>new email</span>
                <input
                  type="email"
                  value={nextEmail}
                  autoComplete="email"
                  autoFocus
                  onChange={(event) => setNextEmail(event.target.value)}
                />
              </label>
              <div className="email-actions">
                <button type="button" className="button" disabled={busy} onClick={() => setEmailOpen(false)}>
                  cancel
                </button>
                <button type="submit" className="button primary" disabled={busy}>
                  save
                </button>
              </div>
            </form>
          ) : (
            <>
              <span className="you-email-copy">
                <span className="setting-note">email</span>
                <span>{email ?? 'not set'}</span>
                {emailNote ? <span className="setting-note">{emailNote}</span> : null}
              </span>
              <button
                type="button"
                className="chip-button"
                onClick={() => {
                  setNextEmail(email ?? '');
                  setEmailOpen(true);
                }}
              >
                change
              </button>
            </>
          )}
        </div>
      </section>

      {error ? <p className="error">{error}</p> : null}

      <section className="card" aria-labelledby="notify-title">
        <h2 id="notify-title" className="card-title">
          notifications
        </h2>
        <Notifications />
      </section>

      <section className="card" aria-labelledby="privacy-title">
        <div className="card-title-row">
          <h2 id="privacy-title" className="card-title">
            friends see
          </h2>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2.8 12s3.4-6 9.2-6 9.2 6 9.2 6-3.4 6-9.2 6-9.2-6-9.2-6z" />
            <circle cx="12" cy="12" r="2.8" />
          </svg>
        </div>
        <div className="setting-row">
          <span className="setting-label">
            your checks
            <span className="setting-note">{mine.length === 0 ? 'Nothing to share yet.' : sharing ? 'In their feed.' : 'Kept on the board.'}</span>
          </span>
          <Switch label="friends see your checks" on={sharing} disabled={busy || mine.length === 0} onChange={(next) => void share(next)} />
        </div>
      </section>

      {incoming.length > 0 || outgoing.length > 0 || suggestions.length > 0 ? (
        <section className="card" aria-labelledby="friends-title">
          <h2 id="friends-title" className="card-title">
            friends
          </h2>
          {incoming.map((request) => (
            <div key={request.id} className="setting-row">
              <span className="setting-label">{request.display_name}</span>
              <span className="row-actions">
                <button type="button" className="chip-button" disabled={busy} onClick={() => void answer(request.id, false)}>
                  decline
                </button>
                <button type="button" className="chip-button dark" disabled={busy} onClick={() => void answer(request.id, true)}>
                  accept
                </button>
              </span>
            </div>
          ))}
          {outgoing.map((request) => (
            <div key={request.id} className="setting-row">
              <span className="setting-label">{request.display_name}</span>
              <span className="setting-note">waiting</span>
            </div>
          ))}
          {suggestions.map((person) => (
            <div key={person.user_id} className="setting-row">
              <span className="setting-label">{person.display_name}</span>
              <button type="button" className="chip-button" disabled={busy} onClick={() => void addFriend(person.user_id)}>
                add
              </button>
            </div>
          ))}
        </section>
      ) : null}

      <div className="card">
        <MonthTracker boards={boards} today={today} />
      </div>

      <div className="account-actions">
        <button type="button" className="sign-out" onClick={onSignOut}>
          sign out
        </button>
        {confirmDelete ? (
          <div className="delete-confirm" role="group" aria-label="Delete account">
            <p className="setting-note">This can’t be undone.</p>
            <button type="button" className="delete-account" disabled={busy} onClick={() => void removeAccount()}>
              delete forever
            </button>
            <button type="button" className="chip-button" disabled={busy} onClick={() => setConfirmDelete(false)}>
              keep my account
            </button>
          </div>
        ) : (
          <button type="button" className="delete-account" onClick={() => setConfirmDelete(true)}>
            delete account
          </button>
        )}
      </div>
    </main>
  );
}
