# Momentum mobile sync lab

This is a sample-data test, not a migration or a mobile release. `sync-lab.html`
is a separate entry point. It never imports the real Momentum database, uses no
backup files, and generates all sample values itself. It does not award XP or
materialize Planner tasks. Unconfigured local samples live in a different
database from configured cloud samples and are not copied into it.

## Free test setup

1. Use [Dexie Cloud Free](https://dexie.org/pricing). On your Mac, in this repo,
   run `npx dexie-cloud create` and verify your email with the code it sends.
   This creates a new, empty Dexie Cloud database. See the
   [official setup walkthrough](https://dexie.org/docs/Tutorial/Dexie-Cloud).
2. Keep `dexie-cloud.key` and `dexie-cloud.json` on your machine; Git ignores them.
   Do not share the key, credentials, or verification code. The HTTPS `dbUrl`
   from `dexie-cloud.json` is the only connection value the frontend needs.
3. For local testing, add `VITE_MOMENTUM_SYNC_LAB_URL=<dbUrl>` to `.env.local`,
   allow the test origin with `npx dexie-cloud whitelist http://localhost:5173`,
   then run `npm run dev -- --port 5173 --strictPort`. Open
   `http://localhost:5173/sync-lab.html`. Without the URL, this page works in
   local-only mode with no sign-in or network sync.
4. For phone testing, use a dedicated HTTPS preview, not the normal production
   deployment. Set `VITE_MOMENTUM_SYNC_LAB=true` and
   `VITE_MOMENTUM_SYNC_LAB_URL=<dbUrl>` for that preview only, allow its exact web
   origin with `npx dexie-cloud whitelist <preview-origin>`, and open `/sync-lab`
   on both devices. Do not put the administrative key in Vercel. In
   [Dexie Cloud Manager](https://manager.dexie.cloud), check the test account's
   user policy/seat and restrict enrollment before distributing a preview.

A normal build omits the lab entry, and Vercel production builds always omit it.
The `agent/mobile-sync-lab` Vercel branch builds the lab automatically and can
accept `#database=<dbUrl>` on its `/sync-lab` link. Use only your own sample database
and verify the displayed hostname before signing in. The URL fragment is not
part of the request to Vercel or stored in Git.

The test does not install a service worker
or promise that a closed app can launch while offline. Email sign-in happens online.

## Two-device acceptance test (live cloud not run yet)

1. Sign in to the lab with the same email on both devices; wait for **Up to date**.
2. Add a sample block on the Mac. Verify it appears automatically on the phone,
   then log a workout on the phone and confirm the block link and set values on the Mac.
3. While the lab is open, go offline on the phone. Log another workout, add a
   sample transaction, and check off the sample Lift habit. Check off Lift on the
   Mac for the same date. Reconnect the phone. Verify exactly one new workout,
   one transaction for $12.34, and one habit check-in for that date on both.
4. Complete a task on the phone and remove a different sample on the Mac. Verify
   both changes converge. Refresh both devices and verify that records persist.
5. Sign into a separate browser profile with a different allowed test account
   and verify it cannot see the first account's rows. Check the Free limits in
   the dashboard before considering any real-data rollout.

## What comes after the lab

The shared test covers identifiers, authentication, and reconnect behavior
across workouts, tasks, habits, and transactions. Real sync still needs an
explicit migration from numeric local IDs, stable cross-device references, and
an opt-in rollout tested against a copy. Add Athletics first, then task and habit
completion (including XP deduplication), then the ledger. Ledger rollout must
test duplicate transactions, closed months, reconciliation, and verified backups.

### Prepare a local Athletics-only copy

In the Mac Momentum app, use Settings to export a regular backup. Keep that
full backup on your Mac. From this checkout, run the following with your file:

```sh
node scripts/prepare-athletics-pilot.mjs "/path/to/momentum-backup.json"
```

This dry run prints block and workout counts and the size of the filtered data.
If those counts look right, add a second argument for a new local output path:

```sh
node scripts/prepare-athletics-pilot.mjs "/path/to/momentum-backup.json" "/path/to/athletics-pilot.json"
```

The output keeps active/non-deleted blocks, their available routines, and
completed/non-deleted workouts and sets. It excludes Finance, tasks, habits,
XP, and app preferences. Workout notes are kept and may be personal. The
script cannot overwrite a file or upload anything. Do not load this copy into
the sample cloud database; a separate private Athletics pilot is the next step.
