import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.78.0';
import imported from 'npm:web-push@3.6.7';

const SITE = 'https://pepperpopper4.github.io/Habits/';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type WebPush = {
  setVapidDetails: (subject: string, publicKey: string, privateKey: string) => void;
  sendNotification: (
    subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
    payload: string,
    options: { TTL: number; urgency: string; topic: string },
  ) => Promise<unknown>;
};

type Notice = {
  dispatchId: string;
  recipients: string[];
  body: string;
};

const webpushModule = imported as WebPush & { default?: WebPush };
const webpush = webpushModule.default ?? webpushModule;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function clean(value: string | null | undefined, fallback: string) {
  const text = (value ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  return text.slice(0, 80) || fallback;
}

function fresh(createdAt: string | null | undefined) {
  const age = Date.now() - new Date(createdAt ?? '').getTime();
  return Number.isFinite(age) && age < 15 * 60 * 1000 && age > -60_000;
}

function topicFor(id: string) {
  const topic = id.replace(/[^A-Za-z0-9]/g, '').slice(0, 32);
  return topic || 'habits';
}

async function actorName(admin: SupabaseClient, userId: string, pairId: string) {
  const [{ data: profile }, { data: participant }] = await Promise.all([
    admin.from('profiles').select('display_name').eq('user_id', userId).maybeSingle(),
    admin.from('participants').select('display_name').eq('pair_id', pairId).eq('user_id', userId).maybeSingle(),
  ]);
  return clean(profile?.display_name || participant?.display_name, 'Someone');
}

async function noticeFor(admin: SupabaseClient, userId: string, kind: string, trackId: string): Promise<Notice | Response> {
  const { data: track, error: trackError } = await admin
    .from('tracks')
    .select('id, name, kind, visibility, pair_id, owner_id')
    .eq('id', trackId)
    .maybeSingle();
  if (trackError || !track) return json({ sent: 0 });

  const habit = clean(track.name, 'a habit');
  const name = await actorName(admin, userId, track.pair_id);

  if (kind === 'nudge') {
    const { data: nudge } = await admin
      .from('nudges')
      .select('id, to_user_id, created_at')
      .eq('track_id', trackId)
      .eq('from_user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!nudge || nudge.to_user_id === userId || !fresh(nudge.created_at)) return json({ sent: 0 });
    return {
      dispatchId: `nudge:${nudge.id}`,
      recipients: [nudge.to_user_id],
      body: `${name} nudged you about ${habit}`,
    };
  }

  if (track.visibility !== 'public') return json({ sent: 0 });
  const { data: owner } = await admin.from('participants').select('user_id').eq('id', track.owner_id).maybeSingle();
  if (!owner || owner.user_id !== userId) return json({ sent: 0 });
  const { data: check } = await admin
    .from('checks')
    .select('id, created_at')
    .eq('track_id', trackId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!check || !fresh(check.created_at)) return json({ sent: 0 });
  const { data: friendships } = await admin
    .from('friendships')
    .select('requester_id, addressee_id')
    .eq('status', 'accepted')
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);
  const recipients = (friendships ?? [])
    .map((row) => (row.requester_id === userId ? row.addressee_id : row.requester_id))
    .filter((id) => id && id !== userId);
  const phrase = track.kind === 'vice' ? 'avoided' : 'kept';
  return {
    dispatchId: `check:${check.id}`,
    recipients: [...new Set(recipients)],
    body: `${name} ${phrase} ${habit}`,
  };
}

async function claim(admin: SupabaseClient, dispatchId: string) {
  const { error } = await admin.from('push_dispatches').insert({ id: dispatchId });
  if (!error) return true;
  if (error.code === '23505') return false;
  throw error;
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return json({ error: 'post only' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const subject = Deno.env.get('VAPID_SUBJECT');
  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY');
  if (!supabaseUrl || !anonKey || !serviceKey || !subject || !publicKey || !privateKey) {
    return json({ error: 'notifications are not configured' }, 500);
  }

  const authorization = request.headers.get('Authorization');
  if (!authorization) return json({ error: 'sign in first' }, 401);
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  const userId = userData.user?.id;
  if (userError || !userId || !UUID.test(userId)) return json({ error: 'sign in first' }, 401);

  let body: { kind?: unknown; trackId?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad request' }, 400);
  }
  const kind = body.kind;
  const trackId = body.trackId;
  if ((kind !== 'nudge' && kind !== 'check') || typeof trackId !== 'string' || !UUID.test(trackId)) {
    return json({ error: 'bad request' }, 400);
  }

  const admin = createClient(supabaseUrl, serviceKey);
  const notice = await noticeFor(admin, userId, kind, trackId);
  if (notice instanceof Response) return notice;
  if (notice.recipients.length === 0) return json({ sent: 0 });

  let claimed = false;
  try {
    claimed = await claim(admin, notice.dispatchId);
  } catch {
    return json({ error: 'could not send' }, 500);
  }
  if (!claimed) return json({ sent: 0 });

  const { data: subscriptions, error: subscriptionError } = await admin
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .in('user_id', notice.recipients);
  if (subscriptionError) return json({ error: 'could not send' }, 500);

  webpush.setVapidDetails(subject, publicKey, privateKey);
  const payload = JSON.stringify({
    title: 'Habits',
    body: notice.body,
    tag: notice.dispatchId,
    url: SITE,
  });
  let sent = 0;
  await Promise.all(
    (subscriptions ?? []).map(async (subscription) => {
      try {
        await webpush.sendNotification(
          { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
          payload,
          { TTL: 12 * 60 * 60, urgency: 'high', topic: topicFor(notice.dispatchId) },
        );
        sent += 1;
      } catch (error) {
        const status = typeof error === 'object' && error && 'statusCode' in error ? Number(error.statusCode) : 0;
        if (status === 404 || status === 410) {
          await admin.from('push_subscriptions').delete().eq('id', subscription.id);
        }
      }
    }),
  );
  return json({ sent });
});
