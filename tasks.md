# Implementation Plan: Todo Life Dashboard

## Overview

This plan builds the Todo Life Dashboard incrementally in eight phases: project scaffold → Storage module → Greeting module → Focus Timer module → Todo List module → Quick Links module → Styles → Integration. Each phase produces a working, testable increment. Property-based tests (16 total, ≥ 100 runs each, using fast-check) and unit tests (Jest/Vitest) are written alongside the feature code they validate.

## Task Dependency Graph

```json
{
  "waves": [
    { "wave": 1, "tasks": ["1"] },
    { "wave": 2, "tasks": ["2"] },
    { "wave": 3, "tasks": ["3", "4", "20"] },
    { "wave": 4, "tasks": ["5", "9", "13", "21"] },
    { "wave": 5, "tasks": ["6", "10", "14"] },
    { "wave": 6, "tasks": ["7", "8", "11", "12", "15", "16", "17"] },
    { "wave": 7, "tasks": ["18", "19"] },
    { "wave": 8, "tasks": ["22"] },
    { "wave": 9, "tasks": ["23"] }
  ]
}
```

## Tasks

### Phase 1: Project Scaffold

- [x] 1. Create project file structure
  - Create `index.html` with semantic HTML skeleton (four section placeholders: greeting, focus-timer, todo-list, quick-links)
  - Create `css/styles.css` as an empty stylesheet with CSS custom properties for light/dark themes
  - Create `js/app.js` with the top-level `Dashboard` namespace object and `DOMContentLoaded` initialiser
  - Verify the page loads in a browser without console errors
  - **Relevant requirements:** 13.1, 13.2

### Phase 2: Storage Module

- [x] 2. Implement the Storage module inside `js/app.js`
  - Implement `Storage.available()` — guarded test write/read; returns `boolean`
  - Implement `Storage.get(key)` — reads from `localStorage`, parses JSON, returns value or `null`
  - Implement `Storage.set(key, value)` — serialises to JSON and writes to `localStorage`; is a no-op when unavailable
  - Implement `Storage.remove(key)` — removes key from `localStorage`
  - On startup, call `Storage.available()`; if unavailable, render a non-blocking warning banner
  - **Relevant requirements:** 12.1, 12.2, 12.3

- [x] 3. Write unit tests for Storage module
  - Test `Storage.get` returns `null` for missing keys
  - Test `Storage.set` / `Storage.get` round-trip for string, number, array, and object values
  - Test `Storage.remove` deletes the key so subsequent `get` returns `null`
  - Test `Storage.available` returns `true` in a normal test environment
  - Mock `localStorage` to be unavailable and verify `set` becomes a no-op
  - **Relevant requirements:** 12.1, 12.3

### Phase 3: Greeting Module

- [x] 4. Implement Greeting module — clock, date, and greeting phrase
  - Implement `tickClock()`: format current time as `HH:MM:SS` (zero-padded), format date as `{Weekday}, {D} {Month} {YYYY}` (no leading zero on day), and update the DOM once per second via `setInterval`
  - Implement `getGreetingPhrase(hour)`: pure function returning the correct phrase for hours 0–23 per the boundary table
  - Implement `renderGreeting(name)`: updates the greeting element with phrase + name (defaults to "there")
  - On `Greeting.init()`, start the clock interval and render the initial greeting
  - **Relevant requirements:** 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 2.5

- [x] 5. Implement Greeting module — name input persistence
  - Implement `handleNameSubmit(value)`: trim value; if non-empty and ≤ 100 chars, persist to `dashboard_name` and update greeting; if empty/whitespace, remove `dashboard_name` and revert to "there"
  - On `Greeting.init()`, read `dashboard_name` from Storage, populate the name-input field, and render the greeting
  - **Relevant requirements:** 2.6, 2.7, 2.8

- [x] 6. Implement Greeting module — theme toggle
  - Implement `applyTheme(theme)`: adds `data-theme="dark"` or `data-theme="light"` to `<html>`; defaults to `"light"` for invalid values
  - Implement `handleThemeToggle()`: flips active theme, persists to `dashboard_theme`, calls `applyTheme`, updates toggle button label
  - On `Greeting.init()`, read `dashboard_theme` from Storage; call `applyTheme` with stored value (or `"light"` if absent/invalid) before rendering other elements
  - Toggle button label must show the name of the currently inactive theme
  - **Relevant requirements:** 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8

- [ ] 7. Write unit tests for Greeting module
  - Test `getGreetingPhrase` at exact boundary hours (5, 12, 18, 22) and one mid-range value per band
  - Test `handleNameSubmit` with a valid name, a whitespace-only string, an empty string, and a 101-character string
  - Test `applyTheme` applies correct `data-theme` attribute; verify fallback to `"light"` for invalid input
  - Test `handleThemeToggle` flips theme and updates Storage
  - Test clock format with a mocked `Date` at midnight (00:00:00) and noon (12:00:00)
  - Test date string format with a mocked `Date`
  - **Relevant requirements:** 1.1, 1.2, 2.1–2.8, 3.1–3.6

- [ ] 8. Write property-based tests for Greeting module (Properties 1, 2, 3, 4, 5)
  - **P1 — Clock formatting invariant:** for any `fc.date()`, the formatted time string matches `/^\d{2}:\d{2}:\d{2}$/`
  - **P2 — Date string format invariant:** for any `fc.date()`, the formatted date matches `{Full Weekday}, {D} {Full Month} {YYYY}` (no leading zero on day, four-digit year)
  - **P3 — Greeting phrase correctness:** for any `fc.integer({ min: 0, max: 23 })`, `getGreetingPhrase(hour)` returns exactly one of the four valid phrases consistent with the boundary table
  - **P4 — Name persistence round-trip:** for any `fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0)`, submitting it as name results in `Storage.get("dashboard_name")` returning the trimmed value
  - **P5 — Theme persistence round-trip:** for any `fc.constantFrom("light", "dark")`, toggling to the value persists it; re-applying with the stored value restores the same theme
  - Minimum 100 runs per property
  - **Relevant requirements:** 1.1, 1.2, 2.1–2.4, 2.6, 2.7, 3.2, 3.3, 3.4

### Phase 4: Focus Timer Module

- [x] 9. Implement FocusTimer module — core countdown
  - Define internal state: `{ duration, remaining, intervalId }`
  - Implement `renderDisplay()`: formats `remaining` seconds as `MM:SS`
  - Implement `start()`: begins `setInterval` at 1 Hz, disables Start button, enables Stop button
  - Implement `stop()`: clears interval, enables Start button, disables Stop button
  - Implement `reset()`: calls `stop()`, restores `remaining = duration * 60`, calls `renderDisplay()`
  - Implement `tick()`: decrements `remaining`; calls `onComplete()` when it reaches 0
  - Implement `onComplete()`: stops timer; attempts `Notification` API, falls back to Web Audio API beep, then silent completion
  - On `FocusTimer.init()`, wire Start/Stop/Reset button event listeners and render initial display
  - **Relevant requirements:** 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8

- [x] 10. Implement FocusTimer module — configurable duration
  - Implement `handleDurationSubmit(value)`: parse as integer; if in [1, 180], persist to `dashboard_duration` and reset display; otherwise display inline validation error and retain previous duration
  - On `FocusTimer.init()`, read `dashboard_duration` from Storage; use stored value if valid integer in [1, 180], otherwise default to 25
  - **Relevant requirements:** 5.1, 5.2, 5.3, 5.4, 5.5, 5.6

- [ ] 11. Write unit tests for FocusTimer module
  - Test initial state: `remaining` equals `duration * 60` (default 1500 s)
  - Test `start()` sets interval and updates button states
  - Test `stop()` clears interval, retains remaining time, updates button states
  - Test `reset()` restores remaining to full duration
  - Test `tick()` decrements remaining by 1
  - Test `onComplete()` fires when remaining reaches 0 (mock Notification API)
  - Test `handleDurationSubmit` with 1, 180, 25, 0, 181, -5, 1.5, "abc"
  - Test duration persistence: valid value written to Storage, invalid value leaves Storage unchanged
  - **Relevant requirements:** 4.1–4.8, 5.1–5.6

- [ ] 12. Write property-based tests for FocusTimer module (Properties 6, 7)
  - **P6 — Timer duration validation:** for any `fc.integer({ min: -1000, max: 1000 })`, values in [1, 180] are accepted and persisted; values outside are rejected with an error and the stored duration is unchanged
  - **P7 — Timer duration persistence round-trip:** for any `fc.integer({ min: 1, max: 180 })`, after saving `d`, `Storage.get("dashboard_duration")` returns `d` and `FocusTimer.init()` initialises `remaining` to `d * 60`
  - Minimum 100 runs per property
  - **Relevant requirements:** 5.2, 5.3, 5.4, 5.5

### Phase 5: Todo List Module

- [x] 13. Implement TodoList module — task data operations
  - Define Task shape: `{ id: string, label: string, completed: boolean, createdAt: number }`
  - Implement `generateId()`: returns `Date.now().toString(36) + Math.random().toString(36).slice(2)`
  - Implement `isDuplicate(label, excludeId?)`: trim + lowercase comparison against all tasks (or all except `excludeId`)
  - Implement `addTask(label)`: trim label; reject if empty/whitespace (inline error) or duplicate (inline warning); otherwise push Task, persist, render
  - Implement `editTask(id, newLabel)`: trim; reject if empty/whitespace or duplicate excluding self; atomically update label, persist, render; preserve original on any failure
  - Implement `cancelEdit(id)`: restore display without saving; wire `focusout` on edit input for auto-cancel
  - Implement `toggleComplete(id)`: flip `completed`, persist, render
  - Implement `deleteTask(id)`: remove from array, persist, render
  - On `TodoList.init()`, load `dashboard_tasks` from Storage (default `[]`), render with default sort order
  - **Relevant requirements:** 6.1–6.6, 7.1–7.7, 8.1–8.5

- [x] 14. Implement TodoList module — sorting
  - Implement `getSortedTasks(order)`: pure function returning a sorted copy (does not mutate original array); supports `"newest"` (default), `"oldest"`, `"completed-last"`, `"alpha"`
  - "Newest First": sort by `createdAt` descending
  - "Oldest First": sort by `createdAt` ascending
  - "Completed Last": incomplete tasks before completed tasks (stable within each group)
  - "Alphabetical": `label` A–Z (case-insensitive)
  - Implement `renderList(order)`: full DOM re-render from sorted state; default to "Newest First" on page load
  - Wire sort-control change event to call `renderList` with the selected order
  - **Relevant requirements:** 9.1, 9.2, 9.3, 9.4, 9.5

- [ ] 15. Write unit tests for TodoList module
  - Test `addTask`: valid label adds task; empty label shows error; whitespace-only label shows error; duplicate label shows warning
  - Test `editTask`: valid new label updates task; empty label rejected; duplicate (other task) rejected; editing self with same label accepted; cancel restores original
  - Test `toggleComplete`: incomplete → complete → incomplete (idempotent double-toggle)
  - Test `deleteTask`: correct item removed, list length decreases by 1
  - Test `isDuplicate`: case-insensitive match, trim-normalised match, self-exclusion
  - Test `getSortedTasks` for each sort order: "newest", "oldest", "completed-last", "alpha"
  - Test "Completed Last" with all-incomplete, all-complete, and mixed lists
  - Test persistence: after add/edit/delete/toggle, `Storage.get("dashboard_tasks")` reflects current state
  - **Relevant requirements:** 6.1–6.6, 7.1–7.7, 8.1–8.5, 9.1–9.5

- [ ] 16. Write property-based tests for TodoList module (Properties 8, 9, 10, 11, 12, 13, 14)
  - **P8 — Task addition grows list:** for any task list state and any non-empty, non-duplicate label, `addTask(label)` increases count by exactly 1 and the new task appears in the list
  - **P9 — Empty/whitespace rejection:** for any `fc.string().filter(s => s.trim() === "")`, calling `addTask` or `editTask` leaves the list unchanged and produces a validation error
  - **P10 — Duplicate rejection:** for any task list containing label L, attempting to add or edit a different task to L leaves the list unchanged and displays a duplicate warning
  - **P11 — Task persistence round-trip:** for any sequence of add/edit/delete/toggle operations, serialising tasks to LocalStorage and deserialising produces a structurally equal array
  - **P12 — Completion toggle is its own inverse:** for any Task T, toggling `completed` twice returns T to its original `completed` value
  - **P13 — Sorting does not mutate stored tasks:** for any task list and any sort order, `getSortedTasks(order)` returns a new array and does not modify the original array or LocalStorage
  - **P14 — "Completed Last" sort invariant:** for any task list, applying "Completed Last" sort produces an array where every incomplete task index is lower than every completed task index
  - Minimum 100 runs per property
  - **Relevant requirements:** 6.2, 6.4, 6.5, 7.4, 7.5, 8.2, 8.3, 8.5, 9.2, 9.3, 12.1

### Phase 6: Quick Links Module

- [x] 17. Implement QuickLinks module
  - Define Link shape: `{ id: string, label: string, url: string }`
  - Implement `validateUrl(url)`: uses `new URL()` in `try/catch`; returns `true` if valid, `false` otherwise
  - Implement `normaliseUrl(url)`: if `url` does not start with `http://` or `https://`, prepend `"https://"`; re-validate after prepending
  - Implement `addLink(label, url)`: validate non-empty label and non-empty URL; normalise URL; validate normalised URL; if valid, push Link, persist, render; otherwise show inline validation error
  - Implement `deleteLink(id)`: remove from array, persist, render
  - Implement `renderLinks()`: build clickable buttons with `target="_blank" rel="noopener noreferrer"`; attach Delete control to each
  - On `QuickLinks.init()`, load `dashboard_links` from Storage (default `[]`), render
  - **Relevant requirements:** 10.1–10.7, 11.1–11.2

- [ ] 18. Write unit tests for QuickLinks module
  - Test `addLink`: valid label + valid URL adds link; empty label shows error; empty URL shows error; malformed URL shows error; scheme-less but otherwise valid URL gets `"https://"` prepended
  - Test `deleteLink`: correct link removed, array length decreases by 1
  - Test `validateUrl`: valid URLs return `true`; malformed strings return `false`
  - Test `normaliseUrl`: URLs without scheme get `"https://"` prepended; URLs already with `https://` or `http://` are unchanged
  - Test persistence: after add/delete, `Storage.get("dashboard_links")` reflects current state
  - **Relevant requirements:** 10.1–10.7, 11.1–11.2

- [ ] 19. Write property-based tests for QuickLinks module (Properties 15, 16)
  - **P15 — URL normalisation:** for any URL string that is valid except for lacking an `http://` or `https://` scheme (generated via `fc.webUrl().map(u => u.replace(/^https?:\/\//, ""))`), `normaliseUrl` prepends `"https://"` and the result passes `validateUrl`
  - **P16 — Link persistence round-trip:** for any sequence of add/delete operations on the links array, serialising to LocalStorage and deserialising produces a structurally equal array (same `id`, `label`, `url` for every item)
  - Minimum 100 runs per property
  - **Relevant requirements:** 10.2, 10.6, 11.2, 12.1

### Phase 7: Styles and Responsive Layout

- [x] 20. Implement CSS — layout and responsive breakpoints
  - Define CSS custom properties for light theme colours and dark theme colours (scoped to `[data-theme="dark"]`)
  - Implement multi-column grid/flex layout for viewport ≥ 768 px
  - Implement single-column stacked layout for viewport < 768 px using a media query
  - Ensure no horizontal scrollbar appears at any viewport width
  - **Relevant requirements:** 13.3, 13.4, 13.5

- [x] 21. Implement CSS — component styles
  - Style all four sections: Greeting, Focus Timer, Todo List, Quick Links
  - Apply completion strikethrough style to Completed_Tasks
  - Apply disabled states for Start/Stop timer buttons
  - Style inline validation error and duplicate-warning messages
  - Ensure dark theme palette (dark background, light foreground) is applied to all visible elements when `data-theme="dark"` is active
  - **Relevant requirements:** 3.7, 3.8, 8.2

### Phase 8: Integration and Final Verification

- [x] 22. Wire all modules in `app.js` orchestrator
  - On `DOMContentLoaded`, call `Storage` availability check, then `Greeting.init()`, `FocusTimer.init()`, `TodoList.init()`, `QuickLinks.init()` in order
  - Verify the non-blocking LocalStorage warning banner renders when Storage is unavailable
  - **Relevant requirements:** 12.2, 12.3

- [ ] 23. End-to-end smoke verification
  - Manually load `index.html` in a browser; confirm no console errors on load
  - Verify data survives a page reload (name, theme, duration, tasks, links all restored)
  - Verify multi-column layout at ≥ 768 px viewport and single-column at < 768 px
  - Verify dark/light theme toggle switches visual palette
  - **Relevant requirements:** 12.1, 12.2, 13.3, 13.4, 13.5

## Notes

- All code lives in the two mandated files: `index.html`, `css/styles.css`, `js/app.js`. No build tools, no frameworks.
- Modules use the Revealing Module Pattern (IIFE) inside `app.js`, exposed via a single `Dashboard` namespace global.
- Tests are co-located in a `tests/` directory (e.g. `tests/app.test.js`) and run with Jest or Vitest.
- fast-check is the only PBT library; every property test must run a minimum of 100 iterations.
- Each PBT file must include the tag comment `// Feature: todo-life-dashboard, Property {N}: {description}` above each property test.
- The 16 properties map 1-to-1 with the design document: P1–P5 in Phase 3, P6–P7 in Phase 4, P8–P14 in Phase 5, P15–P16 in Phase 6.
- CSS tasks (20–21) can be worked on in parallel with the JS module phases (3–19).
- Tasks within each phase should be completed in order; phases can overlap where there are no data dependencies.
