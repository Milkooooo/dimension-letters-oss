# Daily planning and dynamic events (v0.3.1 experimental)

The scheduler now supports independent daily tentative plans, a local routine-based template, an optional AI proposal, and recurring public items. This is a single-user foreground prototype, not a server-side autonomous agent.

## Daily plans
Each enabled actor may opt into automatic local generation on the first tick of a UTC date. The template preserves fixed daily windows (including midnight-crossing sleep), marks unspecified time as unscheduled, and suggests generic meal/break and personal-time blocks in free slots. These are planned labels, not completed actions or inferred commitments. An actor may also opt into one independent personal conversation opportunity per date in an available planned interval between 12:00 and 22:00 UTC. Only that actor receives a candidate job; no private schedule label is broadcast as a public event. The mock chooses silence for personal opportunities. Live model may reply or stay silent, subject to the existing manual tick confirmation.

The author can request a one-call compatible model proposal for the selected fictional character. This sends only the profile, date, current minute and routine, not chats or other actors' data. Review and apply explicitly; a request does not mutate the schedule. Output is bounded and validated. Applying a plan preserves elapsed minutes and fixed routine windows, modifies only remaining flexible time, and records revision, provenance and previous version. The UI supports editing proposed future blocks. The planner is UTC-only. It retains a bounded daily history and 100 changes; it does not mark plans as actually completed. A fixed routine change remains authoritative for availability.

## Recurring public items
Choose a daily UTC time and daily, weekday or weekend recurrence. A due item is queued on a tick within two hours, as a planned public item, not an assertion of completion. There is no retroactive replay of missed dates. Stable occurrence keys prevent repeats after queue cleanup. Disabling cancels its outstanding jobs. A local tick never spends model credits; compatible model decisions and plan proposals require separate explicit confirmation. No real appointments or notifications are created.

## Limits
Plan generation is deterministic by default; true model-generated plans require author approval. No automatic paid planning, multi-day AI planning, completion inference, cross-actor private social networks, or server persistence. No background wakeups. No external calendars. Tests cover scheduler mechanics, not behavioral realism. Full browser and live model integration testing remain outstanding.
