# AGENTS.md

## Project structure

```text
draindrop/
├── draindrop.user.js   # Userscript
├── README.md
└── AGENTS.md
```

## Rules for modifying the code

### Linter / Formatter

Use [Biome](https://biomejs.dev/). Always run it after making changes.

```bash
biome check --write --unsafe draindrop.user.js
biome check draindrop.user.js   # Must report zero errors and warnings
```

### Userscript metadata block

Never break the `// ==UserScript==` block at the top of the file.
Keep `@grant none` — do not use `GM_*` APIs.

## Design constraints

### How it works

Draindrop does **not** call the Raindrop REST API directly. It manipulates
the DOM rendered by the Raindrop SPA.

- Bookmarks are rendered as `article[data-id]` elements
- Opening a bookmark in a new tab: read the `href` from
  `[data-button="new_tab"]` and pass it to `window.open`
- Deleting a bookmark: call `.click()` on `[data-button="remove"]`

No external requests, no token interception, no `fetch` patching needed.

### Bookmark limit

`OPEN_LIMIT = 16` caps how many bookmarks are processed per click. This
guards against accidental mass deletion and helps stay within popup blocker
limits. Change the constant to adjust.

### Sync/async split in the click handler

`window.open` must be called inside the **synchronous call stack** of a user
gesture; any `await` before it causes the popup blocker to intervene.

- Keep `onClickBtn` as a **synchronous function** — never make it `async`
- Call all `window.open` calls inside a synchronous `for` loop, then
  delegate deletion to the async `deleteItems` function

### Deletion timing

`deleteItems` awaits 400 ms between each deletion. After the last deletion
it waits a further 600 ms before calling `refreshCount`. Reducing these
delays risks clicking the remove button before the SPA has updated the DOM.

### SPA navigation

Raindrop.io is a SPA that re-renders the page without a full reload. A
`MutationObserver` on `document.documentElement` watches for the
`#rd-open-remove` widget being removed and re-injects the UI when that
happens.

### Waiting for articles

On first injection, `waitForArticles` uses a `MutationObserver` on
`document.body` to detect when `article[data-id]` elements appear, then
calls `refreshCount`. This avoids polling and works regardless of how long
the SPA takes to render the list.
