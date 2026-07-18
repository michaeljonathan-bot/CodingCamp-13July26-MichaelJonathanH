# Design Document: Todo Life Dashboard

## Overview

The Todo Life Dashboard is a standalone, client-side single-page application (SPA) built with plain HTML, CSS, and Vanilla JavaScript — no build tools, no frameworks, no backend. All state lives in `window.localStorage`.

The application is composed of four interactive sections rendered on a single `index.html` page:

1. **Greeting** — real-time clock/date, time-based personalised greeting, theme toggle
2. **Focus Timer** — configurable Pomodoro countdown with start/stop/reset controls
3. **To-Do List** — task CRUD with inline editing, duplicate detection, sorting
4. **Quick Links** — URL bookmarks that open in a new tab

All user data (name, theme, timer duration, tasks, links) is persisted to LocalStorage and restored on page load.

---

## Architecture

The application follows a **module-per-section** architecture. Each section is encapsulated in its own JavaScript module exposed through a single namespaced global object (`Dashboard`). A thin orchestrator (`app.js`) initialises every module in order on `DOMContentLoaded`.

```
index.html
├── css/
│   └── styles.css          ← single stylesheet (Req 13.1)
└── js/
    └── app.js              ← single JS entry-point (Req 13.2)
```

Because the spec mandates a single `js/app.js` file, all module code is co-located inside that one file using the **Revealing Module Pattern** (IIFE-based namespacing). This keeps sections loosely coupled while staying framework-free.

### Data flow

```
Browser event
    │
    ▼
DOM Event Listener  (in section module)
    │
    ▼
Business Logic      (validate, transform)
    │
    ▼
Storage.save()      (serialize → localStorage.setItem)
    │
    ▼
Render()            (update DOM from in-memory state)
```

State is always authoritative in-memory (JS objects/arrays). LocalStorage is a persistence mirror that is read once at init and written on every mutation.

### Diagram — Module Dependency

```mermaid
graph TD
    APP[app.js / DOMContentLoaded]
    APP --> STORAGE[Storage Module]
    APP --> GREETING[Greeting Module]
    APP --> TIMER[FocusTimer Module]
    APP --> TODO[TodoList Module]
    APP --> LINKS[QuickLinks Module]

    GREETING --> STORAGE
    TIMER --> STORAGE
    TODO --> STORAGE
    LINKS --> STORAGE
```

---

## Components and Interfaces

### Storage Module

Central utility consumed by all section modules. Wraps `localStorage` and provides a typed key-value API with fallback for unavailability (Req 12.3).

```js
Storage = {
  get(key)        // → parsed value | null
  set(key, value) // → void  (serialises to JSON)
  remove(key)     // → void
  available()     // → boolean
}
```

LocalStorage keys:

| Key                  | Type     | Description                          |
|----------------------|----------|--------------------------------------|
| `dashboard_name`     | string   | User's display name                  |
| `dashboard_theme`    | string   | `"light"` or `"dark"`               |
| `dashboard_duration` | number   | Pomodoro duration in whole minutes   |
| `dashboard_tasks`    | Task[]   | Serialised task array                |
| `dashboard_links`    | Link[]   | Serialised link array                |

---

### Greeting Module

Manages the clock, date, greeting phrase, name input, and theme toggle.

**Public interface:**

```js
Greeting = {
  init()          // wire DOM, start intervals, load persisted state
}
```

**Internal responsibilities:**

- `tickClock()` — called every second via `setInterval`; formats and renders HH:MM:SS and date string; checks if greeting phrase needs updating (Req 1.3, 1.4, 2.9)
- `getGreetingPhrase(hour)` — pure function; returns "Good morning/afternoon/evening/night" based on hour (Req 2.1–2.4)
- `renderGreeting(name)` — updates the DOM greeting text (Req 2.5–2.7)
- `handleNameSubmit(value)` — trims, validates ≤ 100 chars, persists or removes name (Req 2.6–2.8)
- `handleThemeToggle()` — toggles theme, updates DOM classes, persists (Req 3.1–3.3)
- `applyTheme(theme)` — adds/removes `data-theme` attribute on `<html>` element (Req 3.4–3.8)

---

### FocusTimer Module

Manages the countdown, control states, duration config, and completion notification.

**Public interface:**

```js
FocusTimer = {
  init()          // wire DOM, load persisted duration
}
```

**Internal state:**

```js
{
  duration: number,       // current Pomodoro_Duration in minutes
  remaining: number,      // remaining seconds
  intervalId: number|null // setInterval handle while active
}
```

**Internal responsibilities:**

- `start()` — begins `setInterval` at 1 Hz, disables Start, enables Stop (Req 4.3, 4.7)
- `stop()` — clears interval, enables Start, disables Stop (Req 4.4, 4.8)
- `reset()` — calls `stop()`, restores `remaining` to `duration * 60` (Req 4.5)
- `tick()` — decrements remaining; calls `onComplete()` at 0 (Req 4.3)
- `onComplete()` — stops timer, attempts `Notification` API, falls back to `alert()` or `<audio>` beep (Req 4.6)
- `renderDisplay()` — formats remaining seconds as MM:SS (Req 4.2)
- `handleDurationSubmit(value)` — validates 1–180, persists, resets display (Req 5.2–5.4)

---

### TodoList Module

Manages task creation, inline editing, completion toggling, deletion, and sorting.

**Public interface:**

```js
TodoList = {
  init()          // wire DOM, load persisted tasks, render
}
```

**Internal state:**

```js
tasks: Array<Task>
// Task = { id: string, label: string, completed: boolean, createdAt: number }
```

**Internal responsibilities:**

- `addTask(label)` — validates non-empty, checks duplicates, pushes Task, persists, renders (Req 6.2–6.5)
- `editTask(id, newLabel)` — validates non-empty, checks duplicates (excluding self), updates, persists, renders (Req 7.3–7.5)
- `cancelEdit(id)` — restores display without saving (Req 7.6, 7.7)
- `toggleComplete(id)` — flips `completed`, persists, renders (Req 8.2–8.3)
- `deleteTask(id)` — removes from array, persists, renders (Req 8.5)
- `getSortedTasks(order)` — pure function; returns a sorted copy (Req 9.1–9.4)
- `renderList(order)` — full re-render from sorted state (Req 9.2, 9.5)
- `isDuplicate(label, excludeId?)` — case-insensitive, trim-normalised comparison (Req 6.5, 7.5)
- `generateId()` — returns `Date.now().toString(36) + Math.random().toString(36).slice(2)`

---

### QuickLinks Module

Manages link creation, rendering as clickable buttons, and deletion.

**Public interface:**

```js
QuickLinks = {
  init()          // wire DOM, load persisted links, render
}
```

**Internal state:**

```js
links: Array<Link>
// Link = { id: string, label: string, url: string }
```

**Internal responsibilities:**

- `addLink(label, url)` — validates non-empty label and URL, normalises scheme, persists, renders (Req 10.2–10.6)
- `deleteLink(id)` — removes from array, persists, renders (Req 11.2)
- `normaliseUrl(url)` — prepends `"https://"` if scheme is absent but URL is otherwise valid (Req 10.6)
- `validateUrl(url)` — uses `new URL()` constructor; returns `true/false` (Req 10.5)
- `renderLinks()` — builds link buttons; each has `target="_blank" rel="noopener noreferrer"` (Req 10.3)

---

## Data Models

### Task

```ts
interface Task {
  id:         string;   // unique opaque identifier
  label:      string;   // display text (trimmed, original case)
  completed:  boolean;  // completion state
  createdAt:  number;   // Unix timestamp (ms) for sort ordering
}
```

### Link

```ts
interface Link {
  id:    string;  // unique opaque identifier
  label: string;  // display name for the button
  url:   string;  // fully-qualified URL (always has http(s):// prefix)
}
```

### LocalStorage Schema

All values are stored as JSON strings and parsed on read.

```
dashboard_name     → "Alice"
dashboard_theme    → "dark"
dashboard_duration → 25
dashboard_tasks    → [{ id, label, completed, createdAt }, ...]
dashboard_links    → [{ id, label, url }, ...]
```

### Greeting Phrase Boundaries

| Hour range       | Phrase          |
|------------------|-----------------|
| 05:00 – 11:59    | Good morning    |
| 12:00 – 17:59    | Good afternoon  |
| 18:00 – 21:59    | Good evening    |
| 22:00 – 04:59    | Good night      |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Clock formatting invariant

*For any* valid JavaScript `Date` object, the formatted time string produced by `tickClock` SHALL match the pattern `HH:MM:SS` where each segment is exactly two digits (zero-padded).

**Validates: Requirements 1.1**

---

### Property 2: Date string format invariant

*For any* valid JavaScript `Date` object, the formatted date string SHALL match the pattern `{Weekday}, {D} {Month} {YYYY}` where weekday and month are full English names, day has no leading zero, and year is four digits.

**Validates: Requirements 1.2**

---

### Property 3: Greeting phrase correctness

*For any* hour value (0–23), `getGreetingPhrase(hour)` SHALL return exactly one of the four valid phrases, and the mapping SHALL be consistent with the boundary table (05–11 → morning, 12–17 → afternoon, 18–21 → evening, 22–4 → night).

**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

---

### Property 4: Name persistence round-trip

*For any* non-empty string of at most 100 characters (after trimming), submitting it as the user name SHALL result in `Storage.get("dashboard_name")` returning the trimmed value.

**Validates: Requirements 2.6, 2.7**

---

### Property 5: Theme persistence round-trip

*For any* theme value (`"light"` or `"dark"`), toggling the theme SHALL persist the new value to LocalStorage, and reloading (re-calling `applyTheme` with the stored value) SHALL restore the same theme.

**Validates: Requirements 3.2, 3.3, 3.4**

---

### Property 6: Timer duration validation

*For any* integer input to `handleDurationSubmit`, values in [1, 180] SHALL be accepted and persisted, and values outside that range SHALL be rejected with an error message — the stored duration SHALL remain unchanged on rejection.

**Validates: Requirements 5.2, 5.3, 5.4**

---

### Property 7: Timer duration persistence round-trip

*For any* valid Pomodoro duration d ∈ [1, 180], after saving d, `Storage.get("dashboard_duration")` SHALL return d, and a fresh `FocusTimer.init()` call SHALL initialise `remaining` to `d * 60` seconds.

**Validates: Requirements 5.3, 5.5**

---

### Property 8: Task addition grows the list

*For any* task list state and any non-empty, non-duplicate label string, calling `addTask(label)` SHALL increase the task count by exactly 1 and the new task SHALL appear in the list.

**Validates: Requirements 6.2**

---

### Property 9: Empty and whitespace-only labels are rejected

*For any* string composed entirely of whitespace characters (including the empty string), calling `addTask` or `editTask` with that string SHALL leave the task list unchanged and produce a validation error.

**Validates: Requirements 6.4, 7.4**

---

### Property 10: Duplicate labels are rejected

*For any* task list containing task T with label L (case-normalised, trimmed), attempting to add or edit a different task to label L SHALL leave the list unchanged and display a duplicate-warning message.

**Validates: Requirements 6.5, 7.5**

---

### Property 11: Task persistence round-trip

*For any* sequence of add/edit/delete/toggle operations on the task list, serialising the resulting tasks array to LocalStorage and then deserialising it SHALL produce a structurally equal array (same id, label, completed, createdAt for every item).

**Validates: Requirements 6.2, 8.2, 8.3, 8.5, 12.1**

---

### Property 12: Completion toggle is its own inverse

*For any* task T, toggling its completion state twice SHALL return T to its original `completed` value.

**Validates: Requirements 8.2, 8.3**

---

### Property 13: Sorting does not mutate stored tasks

*For any* task list and any sort order, calling `getSortedTasks(order)` SHALL return a new array with the same elements and SHALL not modify the original `tasks` array or LocalStorage.

**Validates: Requirements 9.2**

---

### Property 14: "Completed Last" sort invariant

*For any* task list, applying the "Completed Last" sort SHALL produce an array where every incomplete task appears at a lower index than every completed task.

**Validates: Requirements 9.3**

---

### Property 15: URL normalisation

*For any* URL string that is valid except for lacking an `http://` or `https://` scheme, `normaliseUrl` SHALL prepend `"https://"` and the result SHALL pass `validateUrl`.

**Validates: Requirements 10.6**

---

### Property 16: Link persistence round-trip

*For any* sequence of add/delete operations on the links array, serialising to LocalStorage and deserialising SHALL produce a structurally equal array (same id, label, url for every item).

**Validates: Requirements 10.2, 11.2, 12.1**

---

## Error Handling

### LocalStorage Unavailability (Req 12.3)

`Storage.available()` is called once at startup via a guarded test write/read. If unavailable (private browsing + full storage, or `SecurityError`):

- All modules initialise with in-memory defaults
- A non-blocking warning banner is rendered above the main content
- All `Storage.set()` calls become no-ops (no thrown errors)

### Invalid Stored Values

Each module independently validates values read from LocalStorage. Fallback rules:

| Key                  | Invalid value condition              | Fallback            |
|----------------------|--------------------------------------|---------------------|
| `dashboard_theme`    | Not exactly `"light"` or `"dark"`   | `"light"`           |
| `dashboard_duration` | Not integer in [1, 180]              | `25`                |
| `dashboard_tasks`    | Not a valid JSON array               | `[]`                |
| `dashboard_links`    | Not a valid JSON array               | `[]`                |
| `dashboard_name`     | Any value is acceptable (or absent)  | `""` (shows "there")|

### Timer Notification Failure (Req 4.6)

`Notification.permission` is checked before requesting. On denial or API absence, the code falls back to a short `<audio>` beep generated via the Web Audio API (`AudioContext`). If that also fails (e.g., no audio hardware), the timer still completes silently without throwing.

### URL Validation (Req 10.5)

Uses `new URL(candidate)` wrapped in `try/catch`. If it throws, the URL is invalid. After prepending `"https://"` for scheme-less inputs, the constructed URL is re-validated.

### Edit Auto-Cancel (Req 7.7)

A `focusout` listener on the edit input fires `cancelEdit(id)` when focus moves outside the input element. This is defensive — it runs even if the user navigates via keyboard.

---

## Testing Strategy

### Dual-Testing Approach

Unit tests cover specific examples, edge cases, and error conditions. Property-based tests verify universal invariants across large generated input spaces. Both are necessary for comprehensive correctness coverage.

### Unit Tests (Example-Based)

Recommended framework: **Jest** (or Vitest for ESM-native compatibility).

Key test scenarios:

- Clock / date formatting with mocked `Date`
- Greeting phrase at exact boundary hours (5, 12, 18, 22) and one value inside each range
- Theme toggle: initial state, toggle, double-toggle, invalid stored value fallback
- Timer: start → stop retains time, reset restores duration, 00:00 triggers completion
- Task add: valid, empty, whitespace, duplicate
- Task edit: valid update, empty rejection, duplicate rejection, cancel restores original
- Task completion toggle: incomplete → complete → incomplete
- Task delete: correct item removed, list length decreases
- Sort: each sort order on a mixed list (incomplete + completed, various labels)
- Link add: valid, empty label, empty URL, bad URL, scheme-less URL
- Link delete
- LocalStorage unavailability: all sections render with defaults

### Property-Based Tests

Recommended library: **fast-check** (works in Node.js/browser, compatible with Jest/Vitest).

Each property corresponds to a design property above. Configuration: **minimum 100 runs** per property.

| Design Property | fast-check Arbitraries | What varies |
|---|---|---|
| P1 – Clock format | `fc.date()` | Any Date value |
| P2 – Date string format | `fc.date()` | Any Date value |
| P3 – Greeting phrase | `fc.integer({ min: 0, max: 23 })` | Hour 0–23 |
| P4 – Name round-trip | `fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0)` | Valid name strings |
| P5 – Theme round-trip | `fc.constantFrom("light", "dark")` | Either theme value |
| P6 – Duration validation | `fc.integer({ min: -1000, max: 1000 })` | Wide integer range |
| P7 – Duration round-trip | `fc.integer({ min: 1, max: 180 })` | Valid durations |
| P8 – Task add grows list | `fc.array(fc.string())`, `fc.string()` | List states + label |
| P9 – Empty/whitespace rejection | `fc.string().filter(s => s.trim() === "")` | Whitespace strings |
| P10 – Duplicate rejection | `fc.array(fc.string({ minLength: 1 }))` | Lists with duplicates |
| P11 – Task persistence round-trip | `fc.array(taskArbitrary())` | Random Task arrays |
| P12 – Toggle is involution | `fc.record({...})` | Random Task objects |
| P13 – Sort non-mutation | `fc.array(taskArbitrary())`, `fc.constantFrom(...)` | Lists + sort orders |
| P14 – Completed Last invariant | `fc.array(taskArbitrary())` | Mixed task arrays |
| P15 – URL normalisation | `fc.webUrl({ withQueryParameters: false }).map(u => u.replace(/^https?:\/\//, ""))` | Scheme-less URLs |
| P16 – Link round-trip | `fc.array(linkArbitrary())` | Random Link arrays |

**Tag format** (comment above each property test):
```
// Feature: todo-life-dashboard, Property {N}: {property_text}
```

### Integration / Smoke Tests

- Page loads without errors in a real browser (Playwright or manual)
- LocalStorage write/read cycle end-to-end
- Notification permission request fires (mocked)
- Viewport ≥ 768px → multi-column layout; < 768px → single-column layout

### Why PBT Applies Here

The core business logic (formatting, validation, sorting, persistence serialisation, URL normalisation) consists of pure or near-pure functions with large input spaces. Property-based testing is well-suited to catch boundary errors in:

- Clock/date formatting (edge: midnight, DST transitions)
- Greeting phrase boundaries (edge: exactly hour 5, 12, 18, 22)
- Duration validation (edge: 0, 1, 180, 181)
- Duplicate detection (edge: same string different case, leading/trailing spaces)
- Sort invariants (edge: all completed, all incomplete, single item)
- URL normalisation (edge: double slashes, `ftp://` prefix, IP addresses)
