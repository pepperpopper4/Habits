import { supabase } from './supabase';
import type { BoardData, FeedItem, FriendCard, FriendRequest, Kind, Nudge, Profile, Standing, Visibility } from '../types';

export type TrackInput = {
  name: string;
  kind: Kind;
  gain: number;
  loss: number;
  weekdays: number;
  visibility: Visibility;
};

function missingSchema(error: { message?: string; code?: string }): boolean {
  const message = error.message ?? '';
  return error.code === 'PGRST205' || error.code === '42P01' || /schema cache/i.test(message) || /does not exist/i.test(message);
}

export function messageFrom(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    const code = 'code' in error && typeof error.code === 'string' ? error.code : '';
    if (code === '42501' || /row-level security/i.test(error.message)) {
      return 'That day is locked.';
    }
    if (/could not find the function/i.test(error.message) || /schema cache/i.test(error.message)) {
      return 'Update the database first. In Supabase, open the SQL editor and run supabase/schema.sql again.';
    }
    return error.message;
  }
  return 'Something went wrong.';
}

export async function fetchBoard(pairId: string): Promise<BoardData> {
  const [pair, participants, tracks, offers, checks, nudges] = await Promise.all([
    supabase.from('pairs').select('*').eq('id', pairId).single(),
    supabase.from('participants').select('*').eq('pair_id', pairId).order('seat'),
    supabase.from('tracks').select('*').eq('pair_id', pairId).order('created_at'),
    supabase.from('offers').select('*').eq('pair_id', pairId).eq('status', 'pending').order('created_at'),
    supabase.from('checks').select('*').eq('pair_id', pairId),
    supabase.from('nudges').select('*').eq('pair_id', pairId),
  ]);

  const failure = pair.error || participants.error || tracks.error || offers.error || checks.error;
  if (failure) throw failure;
  if (nudges.error && !missingSchema(nudges.error)) throw nudges.error;
  if (!pair.data || !participants.data || !tracks.data || !offers.data || !checks.data) {
    throw new Error('The board did not load.');
  }

  return {
    pair: pair.data,
    participants: participants.data,
    tracks: tracks.data.map((track) => ({
      ...track,
      weekdays: track.weekdays ?? 127,
      visibility: track.visibility === 'public' ? 'public' : 'private',
    })),
    offers: offers.data,
    checks: checks.data,
    nudges: nudges.error ? [] : ((nudges.data ?? []) as Nudge[]),
  };
}

function pairIdFrom(data: unknown): string {
  if (data && typeof data === 'object' && 'pair_id' in data && typeof data.pair_id === 'string') {
    return data.pair_id;
  }
  throw new Error('The board did not come back.');
}

export async function createPair(displayName: string, timezone: string): Promise<string> {
  const { data, error } = await supabase.rpc('create_pair', {
    p_display_name: displayName,
    p_timezone: timezone,
  });
  if (error) throw error;
  return pairIdFrom(data);
}

export async function joinPair(inviteCode: string, displayName: string): Promise<string> {
  const { data, error } = await supabase.rpc('join_pair', {
    p_invite_code: inviteCode,
    p_display_name: displayName,
  });
  if (error) throw error;
  return pairIdFrom(data);
}

export async function deletePair(pairId: string) {
  const { error } = await supabase.rpc('delete_pair', { p_pair_id: pairId });
  if (error) throw error;
}

export async function addTrack(pairId: string, input: TrackInput) {
  const { error } = await supabase.rpc('add_track', {
    p_pair_id: pairId,
    p_name: input.name,
    p_kind: input.kind,
    p_gain: input.gain,
    p_loss: input.loss,
    p_weekdays: input.weekdays,
    p_visibility: input.visibility,
  });
  if (error) throw error;
}

export async function updateTrack(trackId: string, input: TrackInput) {
  const { error } = await supabase.rpc('update_track', {
    p_track_id: trackId,
    p_name: input.name,
    p_kind: input.kind,
    p_gain: input.gain,
    p_loss: input.loss,
    p_weekdays: input.weekdays,
    p_visibility: input.visibility,
  });
  if (error) throw error;
}

export async function nudgeTrack(trackId: string) {
  const { error } = await supabase.rpc('nudge_track', { p_track_id: trackId });
  if (error) throw error;
}

export async function savePushSubscription(endpoint: string, p256dh: string, auth: string) {
  const { error } = await supabase.rpc('save_push_subscription', {
    p_endpoint: endpoint,
    p_p256dh: p256dh,
    p_auth: auth,
  });
  if (error) throw error;
}

export async function deletePushSubscription(endpoint: string) {
  const { error } = await supabase.rpc('delete_push_subscription', { p_endpoint: endpoint });
  if (error) throw error;
}

export async function ensureProfile(): Promise<Profile | null> {
  const { data, error } = await supabase.rpc('ensure_profile');
  if (error) {
    if (missingSchema(error)) return null;
    throw error;
  }
  return data as Profile;
}

export async function updateProfile(displayName: string) {
  const { error } = await supabase.rpc('update_profile', { p_display_name: displayName });
  if (error) throw error;
}

export async function deleteAccount() {
  const { error } = await supabase.rpc('delete_account');
  if (error) throw error;
}

export async function friendFeed(): Promise<FeedItem[]> {
  const { data, error } = await supabase.rpc('friend_feed');
  if (error) throw error;
  return (data ?? []) as FeedItem[];
}

export async function friendRankings(): Promise<Standing[]> {
  const { data, error } = await supabase.rpc('friend_rankings');
  if (error) throw error;
  return (data ?? []) as Standing[];
}

export async function friendSuggestions(): Promise<FriendCard[]> {
  const { data, error } = await supabase.rpc('friend_suggestions');
  if (error) throw error;
  return (data ?? []) as FriendCard[];
}

export async function friendRequests(): Promise<FriendRequest[]> {
  const { data, error } = await supabase.rpc('friend_requests');
  if (error) throw error;
  return (data ?? []) as FriendRequest[];
}

export async function requestFriend(userId: string) {
  const { error } = await supabase.rpc('request_friend', { p_user_id: userId });
  if (error) throw error;
}

export async function respondFriend(friendshipId: string, accept: boolean) {
  const { error } = await supabase.rpc('respond_friend', { p_friendship_id: friendshipId, p_accept: accept });
  if (error) throw error;
}

export async function fetchOwned(pairIds: string[]) {
  if (pairIds.length === 0) return { tracks: [], checks: [] };
  const [tracks, checks] = await Promise.all([
    supabase.from('tracks').select('*').in('pair_id', pairIds),
    supabase.from('checks').select('*').in('pair_id', pairIds),
  ]);
  if (tracks.error) throw tracks.error;
  if (checks.error) throw checks.error;
  return {
    tracks: (tracks.data ?? []).map((track) => ({
      ...track,
      weekdays: track.weekdays ?? 127,
      visibility: track.visibility === 'public' ? 'public' : 'private',
    })),
    checks: checks.data ?? [],
  };
}

export async function proposeTrack(
  pairId: string,
  input: { name: string; kind: Kind; gain: number; loss: number },
) {
  const { error } = await supabase.rpc('propose_track', {
    p_pair_id: pairId,
    p_name: input.name,
    p_kind: input.kind,
    p_gain: input.gain,
    p_loss: input.loss,
  });
  if (!error) return;
  if (!/could not find the function/i.test(error.message) && !/schema cache/i.test(error.message)) throw error;
  const legacy = await supabase.rpc('propose_track', {
    p_name: input.name,
    p_kind: input.kind,
    p_gain: input.gain,
    p_loss: input.loss,
  });
  if (legacy.error) throw legacy.error;
}

export async function respondToOffer(
  offerId: string,
  action: 'accept' | 'decline' | 'counter' | 'withdraw',
  points?: { gain: number; loss: number },
) {
  const { error } = await supabase.rpc('respond_offer', {
    p_offer_id: offerId,
    p_action: action,
    p_gain: points?.gain ?? null,
    p_loss: points?.loss ?? null,
  });
  if (error) throw error;
}
