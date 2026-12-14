# Declarative plugin API v1 (experimental)

Version 0.4.0 introduces a small, data-only extension format. Developers can share JSON manifests without changing core source. No arbitrary JavaScript execution, remote installation, marketplace, npm plugin loading or third-party network access is supported. This is a configuration extension API, not a sandbox for executable code.

## Enable locally
Copy [the example manifest](../plugins/examples.json) to a local file outside the repository. Review entries, replace the example world ID, and set enabled to true only for trusted entries. Set DL_PLUGIN_FILE to the file before starting the web server or persistent worker. By default no manifest is loaded. Invalid manifests fail closed: server validates at startup, worker validates on each tick. Keep files free of secrets. The manifest is not served to the browser.

## Manifest contract
Top-level schema must equal 1; plugins is an array of at most 20. Each entry has unique lowercase slug id, name, numeric three-part version, explicit enabled boolean, and permissions. Unknown fields, unknown permissions and duplicate IDs are rejected. Rules and events are optional arrays of at most 20 each.

| Capability | Data | Behavior |
|---|---|---|
| dialogue.review | rules with id, kind and phrase or limit | Fixed diagnostic functions examine only the generated draft. |
| world.public-event | events with id, worldIds, minute, weekdays and text | Enqueue a declared fictional public item in selected worker worlds. |

Dialogue kinds: phrase-present (case-insensitive literal substring, no regex); bubble-count (above a 1–6 count); total-length (above a 1–3000 character count). Signals contain plugin ID, rule ID and kind; they are advisory to the existing review model, not forced rewrites. No diagnostics run for silence or disabled review. No additional model request is made. The provider receives diagnostic labels during confirmed review; the manifest receives no transcript.

Events use UTC minute offsets 0–1439 and weekdays 0=Sunday through 6=Saturday, with exact world IDs. Evaluated by the mock-only persistent worker, not browser simulation. Events only run in selected, unpaused real-clock worlds within two hours of scheduled minute. Occurrence keys persist per world across queue cleanup. Events enter existing queue and decision budget. No private conversations, player actions or external reminders are generated. Disabling a manifest prevents new plugin events; already queued events are not automatically cancelled. Server hot-reload is not supported.

## Failure and safety
The fixed interpreter validates manifests before use and never evaluates strings as code. Malformed manifests stop the configured run instead of enabling partial extensions. Review fictional event text locally. IDs and event text should not contain confidential information. Worker remains mock-only. This does not provide multi-user authorization, a general-purpose sandbox or dialogue-quality guarantees.

## Next steps
World and character template interchange, a programmatic SDK, plugin compatibility tests and explicit schema migrations are planned. No third-party adoption is claimed.
