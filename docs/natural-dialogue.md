# Natural Dialogue Engine (experimental)

A generic context-aware fictional chat pipeline, not a trained model. No private corpus is included.

- Scope: active world, selected speaker, exact conversation. Group and user-to-character private channels are supported; directed character-to-character relationships inside groups are not yet modeled.
- Evidence: up to three user-curated contrast examples, ranked by lexical overlap with recent messages. Han-character and word matching is lightweight, not semantic search. No automatic ingestion of generated messages. Examples indicate style, not factual history.
- Decision and drafting: reply or silence; output ordered text/emoji bubbles directly. Six bubbles and 3000 characters are technical limits, not targets.
- Review: an optional second model request (enabled by default) compares the draft to a more direct alternative, checking context, unnecessary personality display, needless questions, unsupported knowledge, repetition and natural stopping points. Exact-repeat signals are advisory. Preserve a good draft. Invalid review rejects the turn rather than publishing an unreviewed draft.
- Delivery: validated bubbles become independent records; changes to context invalidate in-flight turns. No model reasoning is stored. No scheduling or artificial typing delay.

Add a situation, optional initial draft, preferred wording and optional reason in the style examples panel. Examples are local until a model generation is requested, then selected examples are sent to the configured provider. Only enter material you have permission to use. Set DL_LANGUAGE_REVIEW=0 to disable review. A speaking turn normally uses two model requests, a silent turn one; mock mode uses none.

## Author feedback
See [author feedback](author-feedback.md) for the opt-in revision-to-example loop introduced in v0.2.2.

## Evaluation and limits
Tests use fictional examples and stubbed model responses. They verify mechanics, not human-level naturalness. Actual quality requires evaluation on diverse consented conversations. Live model and full browser tests remain outstanding. Group relationship profiles, automatic edit ingestion, semantic retrieval, authorized image catalogs, delayed delivery and autonomous scheduling are not implemented. No private data, actual dialogue samples or private backend configuration is included.
