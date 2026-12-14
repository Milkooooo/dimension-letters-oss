# Quality and verification (v0.5.0)

This experimental milestone addresses reliability before adding new features. Run Node.js 22 or later and execute `npm run check`. The command checks all JavaScript module syntax, runs the full Node test suite, runs the SDK example, and verifies all 36 mock benchmark outputs with zero provider requests. It uses a temporary output directory and removes it afterward.

## Changes
- The browser waits for provider discovery and uses local mock output when not in model mode. Compatible-mode HTTP requests now require an explicit confirmation header in addition to same-origin JSON. This is a defense against accidental spending, not authentication, a billing cap, or an authorization boundary.
- Template pair serialization canonicalizes endpoint ordering so a fresh random identity assignment does not change exported pair order.
- Character creation rejects duplicate and reserved IDs and enforces the existing 200-character limit. Message creation rejects duplicate IDs. The browser enforces the 50-world limit on ordinary creation as well as imports.
- Static asset failures return an error instead of an empty successful response.

## Verification status
Regression tests are provided for the fixes, including local HTTP requests to a fake provider that count upstream invocations without using any real AI service. The repository includes a GitHub Actions workflow for Node.js 22 and 24; inspect actual workflow results before treating the checks as passed. A passing release should be based on actual Node and HTTP/browser runs, not just static inspection or stubbed model checks. Real-model interoperability, language quality, browser end-to-end testing, worker/browser synchronization and multi-user security remain outside the verified scope. No production-readiness or research efficacy claim is made.

## Maintainer workflow
Use a small reproducible fictional example for every defect. Do not add personal chat history, private configuration, API credentials, or generated benchmark outputs. See [CONTRIBUTING](../CONTRIBUTING.md) and [SECURITY](../SECURITY.md).
