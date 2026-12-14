# Character social network (v0.3.2 experimental)

A fictional pair conversation is a distinct room with exactly two character members. Its ID is stable regardless of the order used to create it. The local author may view it in the observation room, but the human player cannot send into it as a participant. Existing user-character private and group rooms retain their original scope.

Directed relationship notes are stored independently for A→B and B→A. The model receives only the selected speaker's note and recipient name in the pair context. Transcript, memory, curated examples and feedback use the exact room and speaker scope; group and unrelated pair prompts do not receive them. This is context isolation within one local application, not a multi-user authentication or security boundary. A model can still produce incorrect or invented claims; no semantic information-flow proof is provided.

## Use
Choose two fictional characters, enter the speaker's relationship note, and save to open a pair conversation. Reverse the selection to configure the other perspective. Select the pair in the conversation selector or observation room, select a participant, then request a turn. Silence is valid. To route an enabled actor's existing opt-in daily personal opportunity to the pair, select that direction and click the route button. The existing scheduler creates a single candidate for the initiating actor, not an automatic reciprocal dialogue; another participant may be selected manually. Public events remain public; private content is not copied to group history. Live requests send the scoped pair context to the configured provider after confirmation. Mock mode does not demonstrate realistic private conversation.

## Limits
No background multi-user service, automatic relationship progression, inference of private facts, automatic reciprocal multi-turn chain, knowledge propagation records or cross-channel disclosure engine. The author controls relationship notes and routes. Browser local storage and exports are readable by the local operator. Regression tests target room membership, scoping, direction and routing. Real-model and complete browser testing remain outstanding.
