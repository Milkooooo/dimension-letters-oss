# Developer SDK (v0.4.2 experimental)

The public JavaScript ESM entry point exposes the existing engines for local tools, original interactive fiction, experiments and custom interfaces. Node.js 22+ is the supported runtime. There are no external dependencies or automatic network requests. This is an experimental 0.x API, not a compatibility guarantee.

## Getting started
Clone or obtain the repository and run:
```sh
npm run example:sdk
npm test
```
The example imports from the package's self-reference, creates an original fictional world from a template, adds a scoped memory, runs a mock turn and processes a mock worker tick. It does not require credentials or write files. The package remains private in npm metadata to avoid accidental publication; it is publicly licensed source on GitHub, not an npm registry release.

From code inside this repository, use:
```js
import {createWorld,addCharacter,addMessage,runCharacterTurn} from 'dimension-letters-oss';
let world = createWorld('My fictional world');
const character = addCharacter(world,'Ari','A careful archivist.');
addMessage(world,'user','Hello');
const result = await runCharacterTurn(world,character.id);
world = result.world;
```
External local projects can import the absolute or relative path to sdk/index.mjs from a checked-out copy.

## API groups

| Group | Main functions |
|---|---|
| Communication | createWorld, addCharacter, addMessage |
| Memory and context | remember, forget, contextFor, buildCharacterContext |
| Dialogue | runCharacterTurn, validateTurn, addExample, removeExample, selectExamples |
| Feedback | recordFeedback, latestFeedback, feedbackExamples, clearFeedback |
| Social | openPair, canSpeak, setRelationship, relationshipContext, setRoute |
| Simulation and planning | simInit, actorConfig, availability, setClock, advanceClock, addEvent, onGroupMessage, populateJobs, takeJob, finishJob, planSettings, applyDay, addRecurrence, disableRecurrence |
| Templates | parseTemplate, validateTemplate, exportTemplate, instantiateWorld, instantiateCharacter |
| Extensions | validatePlugins, reviewSignals |
| Local worker | workerEnvelope, validateEnvelope, tickSnapshot |

Low-level operations retain the existing mutation semantics: world/message/relationship/plan helpers generally modify the supplied world; template instantiation and worker ticks create new snapshots. They are intended for trusted local JSON state, not arbitrary untrusted objects or a multi-user authorization boundary. Refer to the corresponding design docs for bounds and semantics.

## High-level dialogue contract

buildCharacterContext(world, characterId, room='group') returns scoped context with at most three manually curated or opted-in feedback examples. runCharacterTurn(world, characterId, room='group', options={}) returns a Promise of {world, turn, messages, requests, source}. The output world is a new snapshot; original state is not modified by the SDK. Silence returns no messages. Invalid model outputs reject without committing. The SDK detects input changes during an in-flight call and rejects stale results; callers must still serialize writes and ensure that the result remains current before saving.

The default mode is mock, no provider calls. To explicitly use a model, pass mode:'model' and a trusted asynchronous complete(messages) callback returning a parsed {action,bubbles} object. The caller owns provider configuration, credentials, consent, budgets, timeouts, error handling and data retention. With review:true (default), speaking turns make at most two callback invocations; silence makes one. Set review:false to skip the second pass. Optional plugins supply advisory diagnostics only. Never use private data with an untrusted callback. A callback is ordinary caller-owned executable code, not a sandboxed plugin.

## State and integration boundaries

The SDK does not read or write browser storage, run background services, automatically trigger network requests, persist output, provide authentication, or synchronize multiple callers. The existing persistent worker is mock-only; tickSnapshot accepts a selected-world envelope and produces a new checkpoint. The caller explicitly persists that checkpoint. Template exports are design-only and need human review. No private source, data or training examples are bundled.

## Compatibility and tests

The repository includes a runnable sample and Node regression tests for package imports, scoped context, mock operation, stubbed provider calls, silence, invalid output, stale results and worker composition. The version constant describes the SDK code release, not a claim of a stable public protocol. Pin a tested commit for deployments. Real model quality and third-party provider interoperability require separate testing.
