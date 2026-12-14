# World simulation (v0.3.0 experimental)

A local, opt-in scheduler for fictional social opportunities. It does not execute real actions and is not a continuously running hosted world.

## Clock
Each world has an independent monotonic clock. Real mode advances by elapsed wall-clock time since its last anchor; manual mode advances 0–1440 minutes per action. Pause excludes elapsed paused time when resumed through the clock controls. Time is displayed in UTC and may diverge from wall time after manual advancement. Chat messages retain their actual creation time; simulation messages also have worldTime and event ID. No retroactive creation timestamps. Old chat messages are unchanged.

## Actors and schedules
Enable actors individually in the world simulation panel. Daily UTC windows use lines such as:
```
09:00-12:00 busy workshop
23:00-07:00 asleep sleep
```
Outside configured windows, an enabled actor is available. Midnight wrap is supported; overlaps are rejected. Windows are author-defined, not AI-generated schedules. Only the chosen actor's current activity enters the model prompt; another actor's private activity is not exposed.

## Events and decisions
A user can arrange a public world event now or within 1440 fictional minutes. A real group message also triggers an opportunity when simulation actors are enabled; private messages never create group jobs. Each due event creates at most one candidate per enabled actor. The starting actor rotates by event index. Busy and sleeping actors wait until available, within a two-hour fictional expiry window. Actors may speak or stay silent. Each candidate uses current group context, scoped memories and selected language examples; no private conversation is included. Independent events can run without a new player message. No player action is invented by the scheduler.

One tick handles at most two decisions, sequentially. A model turn can require up to two requests (draft and review), so a confirmed model tick may use up to four. Foreground automatic ticks every 30 seconds are opt-in, work only in real-clock mock/offline mode, and never call a configured paid model automatically. Closing or hiding the page stops execution. No external job service, background wakeup or server persistence is implemented.

## Queue safeguards
Event/actor keys deduplicate jobs. New player group input cancels outstanding jobs for older player input but does not cancel unrelated public events. In-flight generation checks the selected world, pause state, actor availability, clock and current scoped context before committing; stale results are dropped. Reload marks running jobs interrupted rather than replaying them. Terminal jobs can be cleared; event history is bounded, as is the queue. The simulator is single-user/single-tab: browser storage is not a transactional database or a distributed lock, so do not open multiple active tabs or use as a hosted service.

## Daily planning (v0.3.1)
See [daily planning and dynamic events](daily-planning.md) for the new opt-in daily plan and recurrence layer.

## Limits
The scheduler creates opportunities rather than forcing all characters to speak; the mock is deterministic and visibly labeled, not evidence of autonomous intelligence. Automatic model-driven planning, selective reading receipts, character-to-character private conversations, actual delayed bubble delivery and persistent background orchestration are future work. No private source material is included. Real-model and browser integration testing remain outstanding.
