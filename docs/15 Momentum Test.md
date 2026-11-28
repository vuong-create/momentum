# Momentum Test

The `momentum-test` branch is an isolated design experiment based on production.
Do not merge experimental changes until Evan approves them. No redesign or display
scale change is included in the initial setup.

## Local preview

Run `npm run dev:test` and open http://localhost:5174. Port 5174 is reserved for
Test; strict port checking prevents accidentally launching on the normal app's port.
Do not serve this build on the daily app's origin. Browser storage is isolated by
origin (scheme, hostname, port), not Git branch.

## Hosted preview

After approval to push, push `momentum-test` to GitHub. The existing Vercel Git
integration should create a Preview deployment; verify its actual URL and build
before sharing it. No production merge is needed. Use its stable branch URL for
repeat visits: individual deployment URLs have separate storage. Vercel preview
authentication may apply. Keep the production branch set to `main`.

The Vercel branch environment identifies `momentum-test` automatically. Local
builds use `npm run build:test`. The tab title, install name and persistent page
notice identify Test. A production Vercel build never enables the Test identity.

## Data safety

Production remains at https://momentum-nu-sand.vercel.app. Test uses a different
origin, so IndexedDB and localStorage are separate without changing any schemas,
records or storage keys. Test starts empty; an optional backup restore copies data
into Test only. There is no synchronization. Keep real daily logging in production.
Never clear production storage, uninstall the daily app, or restore a test backup
over production as part of this experiment.

If the experiment is rejected, leave the branch unmerged and stop using its URL.
If accepted, review and merge only approved changes. The installed design skill is
an authoring tool, not a runtime dependency of Momentum.
