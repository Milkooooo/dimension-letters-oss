# Browser workspace (v0.5.1)

The English-first workspace separates world management, chat and author tools. On a narrow viewport the chat comes first, with anchor navigation to worlds and studio. The interface follows system light/dark preference, exposes keyboard focus indicators and uses a labeled conversation log. All existing world, memory, feedback, simulation, relationship and template controls remain available.

Use Explore Harbor Workshop to instantiate the bundled fictional world as a new local world; it starts paused with autonomous actors disabled. Existing data is not replaced. Mock turns run locally and are visibly labeled. New built-in labels are English; previous saved names and user-written text are unchanged.

Unsent chat drafts are isolated by world and room, bounded to 100 in-memory entries, and cleared when sent or when the page is reloaded. Observation rooms hide the player composer; core membership checks remain authoritative. The interface avoids replacing unchanged transcripts and preserves the scroll position when reading older messages.

## Browser smoke verification

The optional Chromium test starts its own mock server on port 8000; stop any existing server first.

```sh
npm install --no-save --package-lock=false playwright@1.66.0
npx playwright install chromium
npm run check:browser
```

Linux CI installs browser system dependencies. Playwright is a pinned optional test dependency, not a runtime dependency. The browser test exercises sample import, mock chat, drafts and private-room isolation, observation guard, persistence after reload, independent world creation, mobile overflow, and absence of unexpected external or POST requests. Desktop and mobile screenshots are saved to browser-results/ and uploaded by CI. This is a Chromium smoke test, not a comprehensive accessibility, cross-browser, security or live-model audit.
