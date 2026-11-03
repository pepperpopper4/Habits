# Habits

A shared habit tracker. It is a webpage you can save to an iPhone home screen. Everyone on a board reads and writes it through Supabase. One account can belong to several boards.

A check marks a habit done or a vice avoided, and scores the gain. An empty box scores the loss. At midnight in the board's timezone, that day's column locks and leaves. Anything still unchecked stays a loss, even if nobody opened the app.

## Setup

1. Create a project at [supabase.com](https://supabase.com).
2. In **Authentication → Providers → Email**, turn off **Confirm email**. Both of you can then sign up and sign in without waiting on a confirmation message.
3. Open the SQL editor and run [supabase/schema.sql](supabase/schema.sql). That creates the tables, the access rules, and the live updates. If the project already has the older two-person schema, run the same file again. The new app cannot join extra boards until that update has run.
4. In **Project Settings → API**, copy the project URL and the anon public key.
5. Copy `.env.example` to `.env.local` and fill in those two values:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

6. Install and start the app:

```
npm install
npm run dev
```

If you use Bun instead of npm, `bun install` and `bun run dev` do the same thing.

Open http://127.0.0.1:5173 on this computer. On an iPhone, the published site is https://pepperpopper4.github.io/Habits/ once GitHub Pages finishes the first deploy. Use Share → Add to Home Screen. The computer does not need to stay on.

Notifications need that Home Screen icon. In the icon’s Profile tab, turn notifications on. A nudge, and a friend’s public check, can then arrive while the app is closed. Private checks stay on the board. Two more setup steps make the sending side work, after `schema.sql` has been run again:

1. In Supabase, set three secrets: `VAPID_PUBLIC_KEY` (the same value as in `src/lib/vapidPublic.ts`), `VAPID_PRIVATE_KEY` (the matching line in `.env.local`), and `VAPID_SUBJECT` (`mailto:198695792+pepperpopper4@users.noreply.github.com`).
2. Deploy `supabase/functions/notify` to the same project. From a machine logged into the Supabase CLI: `supabase functions deploy notify --project-ref ivtsnrzhabostskygxyi`.

The private key stays out of the repo. A normal Safari tab cannot receive these notifications. The Home Screen app can, on iOS 16.4 or later.

GitHub Actions builds the site from the `main` branch. The Supabase URL and anon key are repository secrets named `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. They are baked into the build. Do not commit `.env.local`. The repository is public because free GitHub Pages requires that. The anon key is visible in the built JavaScript; the service role key must stay out of the repo and out of the secrets.

## Using it

Someone creates a board and gets a six-character invite code. Other people create accounts and join with that code. The same account can create or join more boards and switch between them.

Each person checks their own list. Everyone else's lists are visible and cannot be edited. New habits and vices go on your list as soon as you add them.

Settings holds the shared point goal, how a day is scored, the prize for reaching that goal, the timezone that decides midnight, the board name, the people on the board, and one notes box. Raw scoring uses each item's numbers as points. A daily maximum makes a finished day worth the same number of points no matter how many items someone has. The prize is shown at the top of that board. Leaving the notes box saves it. Wipe clears it for everyone on the board. It is a shared note, not a message thread. The person who created the board can delete it.

Keep the anon key in `.env.local`. Do not put the service role key in this app.
