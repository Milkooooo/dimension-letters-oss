# Persistent world worker (v0.3.3 experimental)

The optional local Node worker executes mock simulation ticks independently of the browser while its process is running. It consumes a copy of an explicitly exported local world snapshot. No API key, network call, cloud account or real-world action is required. The worker intentionally does not run real models, even if the web server is configured for them.

## Usage (Node.js 22+)
Export data from the browser UI. Then:
```sh
node worker/cli.mjs list /path/to/export.json
node worker/cli.mjs init /path/to/export.json .dl-worker/state.json WORLD_ID
node worker/cli.mjs tick .dl-worker/state.json
node worker/cli.mjs run .dl-worker/state.json --interval=60
```
Use explicit world IDs from list; multiple IDs can be supplied to init. The continuous process accepts intervals from 30 to 3600 seconds, stops on Ctrl+C or SIGTERM, and does not automatically start on reboot. Use status to inspect committed revision and counts; use export to write a new JSON file for offline inspection:
```sh
node worker/cli.mjs status .dl-worker/state.json
node worker/cli.mjs export .dl-worker/state.json .dl-worker/result.json
```

## Reliability and scope
One process holds a local directory lock. A tick clones the last committed state, advances selected unpaused real-clock worlds, refreshes planning, handles at most two decisions globally by default and commits the full result through a temporary file, file sync and rename in the same directory. Jobs and generated messages are saved together. The worker rotates world order, retains pending work and marks pre-existing running jobs interrupted. Expired opportunities are skipped rather than retroactively fabricated. No automatic retry of interrupted model calls exists because no model calls are made. Paused and manual-clock worlds are not advanced. A process crash can leave an empty lock directory; only remove it after verifying all workers for that state file have stopped. This is a single-machine local filesystem design, not a distributed lock or a guarantee against hardware/power failure. Keep backups.

## Boundaries
The browser state and worker state are separate snapshots, not live synchronized. Do not run both as competing authorities or expect background messages to appear automatically in the browser; export is for offline inspection and future integration. No import UI, multi-user authentication, encrypted storage, live model worker, external service or hosted availability is included. The data files are plaintext; use trusted fictional exports in a dedicated local directory, not private production data. The input validator checks the outer snapshot shape, not every field of arbitrary untrusted JSON. The worker prints counts, not conversation text. Tests cover mock lifecycle, lock exclusion, restart and isolation; live-model behavior is not tested.
