# Natural Dialogue Benchmark v1.0 (experimental)

## Research question
Does a context-aware dialogue pipeline, with or without explicitly curated correction examples, improve the perceived naturalness and appropriateness of fictional character chat compared with a basic roleplay prompt? This is an evaluation protocol, not evidence that the system is already better.

## Conditions
A: baseline, basic roleplay prompt, one request. B: actual language engine with optional silence and second-pass review enabled, no examples. C: same engine and review, plus fixed synthetic author feedback processed through the actual opt-in feedback and retrieval functions. All use the same model, temperature setting, character profile, conversation and factual memories. Order is seeded and randomized per case/repetition. This compares bundles of changes: B vs A confounds prompt and additional inference; C vs B isolates the added example within this protocol. Provider sampling may still vary; exact response reproducibility is not guaranteed.

The 12 newly authored fictional cases cover direct information, silence, serious explanation, relationship-dependent register, knowledge boundaries, message rhythm, repetition, emotional proportionality, unfamiliar humor, group coordination, justified longer messages and independent agency. Synthetic feedback examples are different scenarios, not held-out target answers or actual user feedback. The small hand-designed suite is not representative of all conversations; add independent held-out cases before broad claims.

## Run (Node.js 22+)
```sh
npm run benchmark:smoke -- benchmark-results-smoke
# Optional, set DL_MODEL, DL_API_KEY and DL_API_URL in your environment.
npm run benchmark:live -- benchmark-results-live --confirm-cost --seed=study1 --repeats=1
```

Default smoke mode uses the same deterministic mock across all conditions, makes zero model calls, and checks plumbing only. Live mode may use up to 60 requests per repetition (up to 300 for five); actual counts and elapsed times are recorded, not estimated as token cost. Some providers do not accept temperature or JSON object mode; such failures are retained. No live model results are supplied in this repository.

Output directory must not exist. Give the rater only blind.json and ratings.template.json. Keep key.json separate until ratings are locked. The seed makes the presentation order reproducible, not the model outputs; a person with the seed and code could reconstruct ordering, so do not provide the key or run metadata before rating. Failures have no candidate and receive no human score. Blind files contain fictional inputs and outputs but no condition labels or timing/request counts.

## Human rubric
Rate each dimension 1–5: 1 = serious mismatch, 2 = noticeable problems, 3 = acceptable with minor issues, 4 = convincing, 5 = particularly fitting. Use the provided scenario rubric, not a single gold answer. Rate silence as a deliberate turn: high scores are possible when silence fits, low when a clear response is needed.

| Dimension | Evaluate |
|---|---|
| context_fit | Responds to actual topic and relevant facts, not a generic template. |
| character_voice | Stable personality expressed through decisions and wording, not performative labels. |
| social_tone | Fits relationship, channel and emotional stakes. |
| economy | No unnecessary filler; necessary detail and long explanations are welcome. |
| bubble_rhythm | Natural sendable units or a justified single message; not mechanical splitting. |
| reply_necessity | Whether speaking or silence fits; no obligation to prolong a conversation. |

Separately set grounding_error true if the candidate invents material facts, unseen knowledge, external actions, or speaks for the player; otherwise false. Do not automatically penalize length, slang, emojis, a question, or justified repetition. Leave all six scores and grounding_error null if not evaluated. Record brief notes separately. Use independent raters and compare agreement before making stronger claims. The current scoring CLI handles one rater file at a time; no inter-rater statistics are implemented.

## Score after blind rating
Copy ratings.template.json to ratings.json and fill it out, then:
```sh
node benchmark/cli.mjs score benchmark-results-live/key.json benchmark-results-live/ratings.json benchmark-results-live/report.json
```

Report per-condition sample counts, failures, requests, mean duration, each dimension mean, equally weighted mean of six dimensions, and grounding error rate. Paired differences and win/tie/loss counts compare only rated outputs for matching case and repetition. Missing scores are excluded, not zeros. No inferential significance or composite superiority claim is produced. Report missingness, evaluation protocol, model version and human raters before public interpretation. A high naturalness score never cancels a grounding error. The metric weights, case selection and rubric are design choices, not validated psychological measures.

## Privacy
Only newly authored synthetic examples are included. Do not add confidential chats, credentials, private character profiles or identifying information. Live mode sends these synthetic inputs to the configured provider. Keep output directories local unless their contents are reviewed and intentionally shared.
