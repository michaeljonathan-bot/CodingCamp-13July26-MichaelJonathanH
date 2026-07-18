/**
 * Todo Life Dashboard — app.js
 *
 * Single JavaScript entry-point (Requirement 13.2).
 * All modules are encapsulated using the Revealing Module Pattern (IIFE)
 * and exposed through a single global namespace object: `Dashboard`.
 *
 * Module load order (DOMContentLoaded):
 *   1. Storage  — must initialise first (all other modules depend on it)
 *   2. Greeting — clock, date, greeting phrase, name input, theme toggle
 *   3. FocusTimer — countdown, controls, configurable duration
 *   4. TodoList  — task CRUD, sorting, persistence
 *   5. QuickLinks — link bookmarks, persistence
 */

'use strict';

/* =========================================================
   Dashboard Namespace
   ========================================================= */
const Dashboard = {};


/* =========================================================
   Storage Module
   ========================================================= */
Dashboard.Storage = (function () {
  /** @type {boolean|null} Cached result of the availability check. */
  var _available = null;

  /**
   * Test whether localStorage is accessible by performing a guarded
   * write/read round-trip.  The result is cached after the first call.
   * @returns {boolean}
   */
  function available() {
    if (_available !== null) {
      return _available;
    }
    var TEST_KEY = '__dashboard_storage_test__';
    try {
      window.localStorage.setItem(TEST_KEY, '1');
      var readBack = window.localStorage.getItem(TEST_KEY);
      window.localStorage.removeItem(TEST_KEY);
      _available = readBack === '1';
    } catch (e) {
      // SecurityError or any other exception means localStorage is blocked
      _available = false;
    }
    return _available;
  }

  /**
   * Read a value from localStorage and JSON-parse it.
   * @param {string} key
   * @returns {*} Parsed value, or null if absent or on any error.
   */
  function get(key) {
    if (!available()) {
      return null;
    }
    try {
      var raw = window.localStorage.getItem(key);
      if (raw === null) {
        return null;
      }
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  /**
   * Serialise a value to JSON and write it to localStorage.
   * Is a no-op when localStorage is unavailable.
   * @param {string} key
   * @param {*} value
   */
  function set(key, value) {
    if (!available()) {
      return;
    }
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Silently swallow quota or security errors (no-op on failure)
    }
  }

  /**
   * Remove a key from localStorage.
   * @param {string} key
   */
  function remove(key) {
    if (!available()) {
      return;
    }
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      // Silently swallow unexpected errors
    }
  }

  return { available, get, set, remove };
}());


/* =========================================================
   Greeting Module
   ========================================================= */
Dashboard.Greeting = (function () {

  // ----- DOM references (resolved once in init) -----
  var _clockEl        = null;
  var _dateEl         = null;
  var _greetEl        = null;
  var _nameInputEl    = null;
  var _themeToggleEl  = null;

  // ----- Internal state -----
  var _intervalId  = null;
  var _activeTheme = 'light';

  /** @type {string[]} Full weekday names, Sunday-indexed. */
  var WEEKDAYS = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday',
    'Thursday', 'Friday', 'Saturday'
  ];

  /** @type {string[]} Full month names, zero-indexed. */
  var MONTHS = [
    'January', 'February', 'March', 'April',
    'May', 'June', 'July', 'August',
    'September', 'October', 'November', 'December'
  ];

  /**
   * Zero-pad a number to two digits.
   * @param {number} n
   * @returns {string}
   */
  function _pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  /**
   * Pure function — returns the appropriate greeting phrase for a given hour.
   * Boundary table:
   *   05–11 → "Good morning"
   *   12–17 → "Good afternoon"
   *   18–21 → "Good evening"
   *   22–04 → "Good night"
   *
   * @param {number} hour  Integer 0–23.
   * @returns {string}
   */
  function getGreetingPhrase(hour) {
    if (hour >= 5 && hour <= 11) {
      return 'Good morning';
    }
    if (hour >= 12 && hour <= 17) {
      return 'Good afternoon';
    }
    if (hour >= 18 && hour <= 21) {
      return 'Good evening';
    }
    // Covers 22–23 and 0–4
    return 'Good night';
  }

  /**
   * Update the clock and date DOM elements with the current local time.
   * Called once per second via setInterval.
   */
  function tickClock() {
    var now = new Date();

    // ---- Time: HH:MM:SS ----
    var timeStr = _pad(now.getHours()) + ':' +
                  _pad(now.getMinutes()) + ':' +
                  _pad(now.getSeconds());

    if (_clockEl) {
      _clockEl.textContent = timeStr;
      _clockEl.setAttribute('datetime', timeStr);
    }

    // ---- Date: {Weekday}, {D} {Month} {YYYY} ----
    var dateStr = WEEKDAYS[now.getDay()] + ', ' +
                  now.getDate() + ' ' +
                  MONTHS[now.getMonth()] + ' ' +
                  now.getFullYear();

    if (_dateEl) {
      _dateEl.textContent = dateStr;
      _dateEl.setAttribute('datetime',
        now.getFullYear() + '-' +
        _pad(now.getMonth() + 1) + '-' +
        _pad(now.getDate())
      );
    }
  }

  /**
   * Handle name form submission (Requirements 2.6, 2.8).
   * - Trims the submitted value.
   * - Non-empty AND ≤ 100 chars → persist to Storage and update greeting.
   * - Empty/whitespace → remove from Storage and revert greeting to "there".
   *
   * @param {string} value  Raw value from the name input field.
   */
  function handleNameSubmit(value) {
    var trimmed = (value || '').trim();

    if (trimmed.length > 0 && trimmed.length <= 100) {
      Dashboard.Storage.set('dashboard_name', trimmed);
      renderGreeting(trimmed);
    } else {
      Dashboard.Storage.remove('dashboard_name');
      renderGreeting('');
    }
  }

  /**
   * Update the greeting text element.
   * @param {string} [name]  Display name; defaults to "there" if absent or empty.
   */
  function renderGreeting(name) {
    var displayName = (name && name.trim()) ? name.trim() : 'there';
    var phrase = getGreetingPhrase(new Date().getHours());

    if (_greetEl) {
      _greetEl.textContent = phrase + ', ' + displayName;
    }
  }

  /**
   * Apply a theme by setting the `data-theme` attribute on the <html> element.
   * Only "light" and "dark" are valid; anything else falls back to "light"
   * (Requirements 3.4, 3.5, 3.6).
   *
   * @param {string} theme  "light" or "dark".
   */
  function applyTheme(theme) {
    var resolved = (theme === 'dark') ? 'dark' : 'light';
    _activeTheme = resolved;
    document.documentElement.setAttribute('data-theme', resolved);
  }

  /**
   * Toggle between light and dark themes (Requirements 3.1, 3.2, 3.3).
   * - Flips the active theme.
   * - Persists the new theme to Storage under "dashboard_theme".
   * - Calls applyTheme with the new value.
   * - Updates the toggle button label and aria-label to show the INACTIVE theme name.
   */
  function handleThemeToggle() {
    var newTheme = (_activeTheme === 'light') ? 'dark' : 'light';
    Dashboard.Storage.set('dashboard_theme', newTheme);
    applyTheme(newTheme);
    _updateToggleButton();
  }

  /**
   * Sync the toggle button's visible label and aria-label to reflect the
   * currently INACTIVE theme (the one that will become active on next click).
   * Capitalises the first letter for display (e.g. "Dark", "Light").
   */
  function _updateToggleButton() {
    if (!_themeToggleEl) return;
    var inactiveTheme = (_activeTheme === 'light') ? 'Dark' : 'Light';
    _themeToggleEl.textContent = inactiveTheme;
    _themeToggleEl.setAttribute('aria-label', 'Switch to ' + inactiveTheme.toLowerCase() + ' theme');
  }

  /**
   * Initialise the Greeting module:
   *   - Resolve DOM references
   *   - Apply stored theme before rendering any other elements (Req 3.4, 3.5, 3.6)
   *   - Render the clock/date and greeting immediately
   *   - Start the 1-second interval
   */
  function init() {
    _clockEl        = document.getElementById('clock-display');
    _dateEl         = document.getElementById('date-display');
    _greetEl        = document.getElementById('greeting-text');
    _nameInputEl    = document.getElementById('name-input');
    _themeToggleEl  = document.getElementById('theme-toggle');

    // --- Theme: read stored value and apply before rendering other elements ---
    var storedTheme = Dashboard.Storage.get('dashboard_theme');
    // applyTheme validates and falls back to 'light' for null/invalid values
    applyTheme(storedTheme);
    _updateToggleButton();

    // Wire the theme toggle button (Requirements 3.1, 3.2, 3.3)
    if (_themeToggleEl) {
      _themeToggleEl.addEventListener('click', handleThemeToggle);
    }

    // Read persisted name (may be null)
    var storedName = Dashboard.Storage.get('dashboard_name');

    // Populate the name input with the stored name (Requirement 2.7)
    if (storedName && _nameInputEl) {
      _nameInputEl.value = storedName;
    }

    // Initial render — no waiting for the first tick
    tickClock();
    renderGreeting(storedName || '');

    // Wire the name form submit (Requirements 2.6, 2.8)
    var nameForm = document.getElementById('name-form');
    if (nameForm) {
      nameForm.addEventListener('submit', function (e) {
        e.preventDefault();
        handleNameSubmit(_nameInputEl ? _nameInputEl.value : '');
      });
    }

    // Update clock/date every second; also refresh greeting phrase
    // so it switches automatically at hour boundaries (Req 2.9)
    _intervalId = setInterval(function () {
      tickClock();
      renderGreeting(Dashboard.Storage.get('dashboard_name') || '');
    }, 1000);
  }

  return { init, getGreetingPhrase, renderGreeting, tickClock, handleNameSubmit, applyTheme, handleThemeToggle };
}());


/* =========================================================
   FocusTimer Module
   ========================================================= */
Dashboard.FocusTimer = (function () {

  // ----- DOM references (resolved once in init) -----
  var _displayEl       = null;
  var _startBtn        = null;
  var _stopBtn         = null;
  var _resetBtn        = null;
  var _durationInputEl = null;
  var _durationErrorEl = null;

  // ----- Internal state (Requirements 4.1) -----
  /** @type {number} Duration in minutes (default 25). */
  var _duration   = 25;
  /** @type {number} Remaining seconds. */
  var _remaining  = _duration * 60;
  /** @type {number|null} Active setInterval handle, or null when idle. */
  var _intervalId = null;

  // ----- Private helpers -----

  /**
   * Zero-pad a number to two digits.
   * @param {number} n
   * @returns {string}
   */
  function _pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  /**
   * Format `_remaining` seconds as MM:SS and update the display element.
   * Requirement 4.2
   */
  function renderDisplay() {
    var mins = Math.floor(_remaining / 60);
    var secs = _remaining % 60;
    var formatted = _pad(mins) + ':' + _pad(secs);
    if (_displayEl) {
      _displayEl.textContent = formatted;
    }
  }

  /**
   * Begin the countdown.
   * - Creates a 1-second interval that calls tick() on each fire.
   * - Disables the Start button and enables the Stop button.
   * Requirements 4.3, 4.7
   */
  function start() {
    if (_intervalId !== null) {
      // Already running — guard against double-start
      return;
    }
    _intervalId = setInterval(tick, 1000);
    if (_startBtn) { _startBtn.disabled = true; }
    if (_stopBtn)  { _stopBtn.disabled  = false; }
  }

  /**
   * Pause the countdown.
   * - Clears the interval and retains the remaining time.
   * - Enables the Start button and disables the Stop button.
   * Requirements 4.4, 4.8
   */
  function stop() {
    if (_intervalId !== null) {
      clearInterval(_intervalId);
      _intervalId = null;
    }
    if (_startBtn) { _startBtn.disabled = false; }
    if (_stopBtn)  { _stopBtn.disabled  = true; }
  }

  /**
   * Restore the timer to the full duration without starting it.
   * Requirement 4.5
   */
  function reset() {
    stop();
    _remaining = _duration * 60;
    renderDisplay();
  }

  /**
   * Called once per second while the timer is active.
   * - Decrements remaining.
   * - Calls onComplete() when the countdown reaches zero.
   * Requirement 4.3, 4.6
   */
  function tick() {
    _remaining -= 1;
    renderDisplay();
    if (_remaining <= 0) {
      onComplete();
    }
  }

  /**
   * Fires when the countdown finishes.
   * - Stops the timer.
   * - Attempts a browser Notification; falls back to a Web Audio API beep;
   *   falls back silently if neither is available.
   * Requirement 4.6
   */
  function onComplete() {
    stop();

    // --- Attempt 1: Browser Notification API ---
    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'granted') {
        _fireNotification();
        return;
      }
      if (Notification.permission === 'default') {
        Notification.requestPermission().then(function (perm) {
          if (perm === 'granted') {
            _fireNotification();
          } else {
            _playBeep();
          }
        }).catch(function () {
          _playBeep();
        });
        return;
      }
      // permission === 'denied' — fall through to audio
    }

    // --- Attempt 2: Web Audio API beep ---
    _playBeep();
  }

  /**
   * Show a browser notification for session completion.
   */
  function _fireNotification() {
    try {
      new Notification('Focus session complete!', {
        body: 'Time to take a break.',
        icon: ''
      });
    } catch (e) {
      _playBeep();
    }
  }

  /**
   * Generate a short audible beep via the Web Audio API.
   * Silently does nothing if Web Audio is unavailable.
   */
  function _playBeep() {
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) { return; }
      var ctx        = new AudioCtx();
      var oscillator = ctx.createOscillator();
      var gainNode   = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.type            = 'sine';
      oscillator.frequency.value = 880; // Hz — a high 'A'
      gainNode.gain.setValueAtTime(0.8, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.0);

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 1.0);

      oscillator.onended = function () {
        ctx.close();
      };
    } catch (e) {
      // Silent fallback — timer still operates normally (Req 4.6)
    }
  }

  /**
   * Handle duration form submission (Requirements 5.2, 5.3, 5.4).
   * - Parses value as integer.
   * - Valid (1–180 inclusive): persists to `dashboard_duration`, resets
   *   the display to the new duration, and clears any error message.
   * - Invalid (outside range or non-numeric): shows an inline validation
   *   error and leaves the current duration and Storage unchanged.
   *
   * @param {string} value  Raw string from the duration input field.
   */
  function handleDurationSubmit(value) {
    var parsed = parseInt(value, 10);

    // Reject non-integers and values outside [1, 180]
    if (isNaN(parsed) || parsed < 1 || parsed > 180) {
      // Show inline error — do NOT change duration or Storage (Req 5.4)
      if (_durationErrorEl) {
        _durationErrorEl.textContent = 'Please enter a whole number between 1 and 180.';
        _durationErrorEl.hidden = false;
      }
      // Restore the input to the current valid duration so the user can see it
      if (_durationInputEl) {
        _durationInputEl.value = String(_duration);
      }
      return;
    }

    // Valid duration — persist and reset display (Req 5.3)
    _duration = parsed;
    Dashboard.Storage.set('dashboard_duration', _duration);

    // Clear any previous error
    if (_durationErrorEl) {
      _durationErrorEl.textContent = '';
      _durationErrorEl.hidden = true;
    }

    // Update the input field to reflect the accepted value
    if (_durationInputEl) {
      _durationInputEl.value = String(_duration);
    }

    // Reset the timer display to the new duration (Req 5.3)
    reset();
  }

  /**
   * Initialise the FocusTimer module:
   *   - Resolve DOM references
   *   - Load persisted duration (Req 5.5, 5.6)
   *   - Wire Start / Stop / Reset button listeners
   *   - Wire duration form submit to handleDurationSubmit (Req 5.1)
   *   - Render initial display
   * Requirement 4.1
   */
  function init() {
    _displayEl       = document.getElementById('timer-display');
    _startBtn        = document.getElementById('timer-start');
    _stopBtn         = document.getElementById('timer-stop');
    _resetBtn        = document.getElementById('timer-reset');
    _durationInputEl = document.getElementById('duration-input');
    _durationErrorEl = document.getElementById('duration-error');

    // Read persisted duration; fall back to 25 if absent or invalid (Req 5.5, 5.6)
    var stored = Dashboard.Storage.get('dashboard_duration');
    if (typeof stored === 'number' && Number.isInteger(stored) && stored >= 1 && stored <= 180) {
      _duration = stored;
    } else {
      _duration = 25;
    }
    _remaining = _duration * 60;

    // Populate the duration input with the active duration
    if (_durationInputEl) {
      _durationInputEl.value = String(_duration);
    }

    // Wire Start / Stop / Reset controls
    if (_startBtn) {
      _startBtn.addEventListener('click', start);
    }
    if (_stopBtn) {
      _stopBtn.addEventListener('click', stop);
    }
    if (_resetBtn) {
      _resetBtn.addEventListener('click', reset);
    }

    // Wire duration form submit (Req 5.1, 5.2)
    var durationForm = document.getElementById('duration-form');
    if (durationForm) {
      durationForm.addEventListener('submit', function (e) {
        e.preventDefault();
        handleDurationSubmit(_durationInputEl ? _durationInputEl.value : '');
      });
    }

    // Render initial MM:SS
    renderDisplay();
  }

  return {
    init,
    // Expose internals needed by tests
    start,
    stop,
    reset,
    renderDisplay,
    handleDurationSubmit,
    /** @returns {number} current remaining seconds (read-only accessor for tests) */
    getRemaining: function () { return _remaining; },
    /** @returns {number} current duration in minutes (read-only accessor for tests) */
    getDuration:  function () { return _duration; },
    /**
     * Mutator used by unit tests to update _duration and _remaining
     * without going through the full form flow.
     * @param {number} mins
     */
    _setDuration: function (mins) {
      _duration  = mins;
      _remaining = mins * 60;
    }
  };
}());


/* =========================================================
   TodoList Module
   ========================================================= */
Dashboard.TodoList = (function () {

  // ----- DOM references (resolved once in init) -----
  var _formEl       = null;
  var _inputEl      = null;
  var _errorEl      = null;
  var _listEl       = null;
  var _sortEl       = null;

  // ----- Internal state -----
  /** @type {Array<{id: string, label: string, completed: boolean, createdAt: number}>} */
  var _tasks = [];

  // ----- Storage key -----
  var STORAGE_KEY = 'dashboard_tasks';

  // ----- Private helpers -----

  /**
   * Generate a unique opaque ID.
   * @returns {string}
   */
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  /**
   * Check whether a label already exists in the task list.
   * Comparison is trim + lowercase. If excludeId is provided, that task is
   * skipped (used during editing to exclude the task being edited).
   *
   * @param {string} label
   * @param {string} [excludeId]
   * @returns {boolean}
   */
  function isDuplicate(label, excludeId) {
    var normalised = label.trim().toLowerCase();
    return _tasks.some(function (t) {
      if (excludeId && t.id === excludeId) {
        return false;
      }
      return t.label.trim().toLowerCase() === normalised;
    });
  }

  /**
   * Persist the current in-memory tasks array to LocalStorage.
   */
  function _persist() {
    Dashboard.Storage.set(STORAGE_KEY, _tasks);
  }

  /**
   * Show an inline message on the add-form error element.
   * @param {string} message
   * @param {'error'|'warning'} [type='error']
   */
  function _showAddMessage(message, type) {
    if (!_errorEl) { return; }
    _errorEl.textContent = message;
    _errorEl.hidden = false;
    // Use colour classes to distinguish error vs warning
    _errorEl.className = 'validation-error' + (type === 'warning' ? ' validation-warning' : '');
  }

  /**
   * Clear the add-form error/warning element.
   */
  function _clearAddMessage() {
    if (!_errorEl) { return; }
    _errorEl.textContent = '';
    _errorEl.hidden = true;
    _errorEl.className = 'validation-error';
  }

  /**
   * Return a sorted copy of _tasks without mutating the original array.
   * Supports "newest" (default), "oldest", "completed-last", and "alpha".
   * Full implementation of additional sort orders will be wired in Task 14;
   * this basic version handles "newest" for Task 13 init requirements.
   *
   * @param {string} [order='newest']
   * @returns {Array}
   */
  function getSortedTasks(order) {
    var sorted = _tasks.slice(); // shallow copy — does NOT mutate _tasks

    switch (order) {
      case 'oldest':
        sorted.sort(function (a, b) { return a.createdAt - b.createdAt; });
        break;

      case 'completed-last':
        sorted.sort(function (a, b) {
          if (a.completed === b.completed) { return 0; }
          return a.completed ? 1 : -1;
        });
        break;

      case 'alpha':
        sorted.sort(function (a, b) {
          return a.label.toLowerCase().localeCompare(b.label.toLowerCase());
        });
        break;

      case 'newest':
      default:
        sorted.sort(function (a, b) { return b.createdAt - a.createdAt; });
        break;
    }

    return sorted;
  }

  /**
   * Full re-render of the task list from the current in-memory state.
   * @param {string} [order='newest']
   */
  function renderList(order) {
    if (!_listEl) { return; }

    var sorted = getSortedTasks(order || 'newest');
    _listEl.innerHTML = '';

    if (sorted.length === 0) {
      var emptyMsg = document.createElement('li');
      emptyMsg.className = 'todo__empty';
      emptyMsg.textContent = 'No tasks yet. Add one above!';
      _listEl.appendChild(emptyMsg);
      return;
    }

    sorted.forEach(function (task) {
      _listEl.appendChild(_buildTaskItem(task));
    });
  }

  /**
   * Build and return a <li> element for a single task.
   * @param {{id: string, label: string, completed: boolean, createdAt: number}} task
   * @returns {HTMLLIElement}
   */
  function _buildTaskItem(task) {
    var li = document.createElement('li');
    li.className = 'todo__item' + (task.completed ? ' todo__item--completed' : '');
    li.setAttribute('data-id', task.id);

    // --- Checkbox (completion toggle) ---
    var checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo__checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', 'Mark "' + task.label + '" as ' + (task.completed ? 'incomplete' : 'complete'));
    checkbox.addEventListener('change', function () {
      toggleComplete(task.id);
    });

    // --- Label / display text ---
    var labelSpan = document.createElement('span');
    labelSpan.className = 'todo__label';
    labelSpan.textContent = task.label;

    // --- Edit input (hidden initially) ---
    var editInput = document.createElement('input');
    editInput.type = 'text';
    editInput.className = 'todo__edit-input';
    editInput.value = task.label;
    editInput.setAttribute('aria-label', 'Edit task label');
    editInput.hidden = true;

    // --- Inline edit error ---
    var editError = document.createElement('span');
    editError.className = 'validation-error todo__edit-error';
    editError.hidden = true;
    editError.setAttribute('role', 'alert');
    editError.setAttribute('aria-live', 'polite');

    // --- Edit button ---
    var editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn--icon todo__btn-edit';
    editBtn.textContent = 'Edit';
    editBtn.setAttribute('aria-label', 'Edit task: ' + task.label);
    editBtn.addEventListener('click', function () {
      _activateEdit(task.id, li, labelSpan, editInput, editError, editBtn, saveBtn, cancelBtn);
    });

    // --- Save button (edit mode) ---
    var saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn btn--icon todo__btn-save';
    saveBtn.textContent = 'Save';
    saveBtn.setAttribute('aria-label', 'Save edit');
    saveBtn.hidden = true;
    saveBtn.addEventListener('click', function () {
      _confirmEdit(task.id, editInput.value, editError);
    });

    // --- Cancel button (edit mode) ---
    var cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn btn--icon todo__btn-cancel';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.setAttribute('aria-label', 'Cancel edit');
    cancelBtn.hidden = true;
    cancelBtn.addEventListener('click', function () {
      cancelEdit(task.id);
    });

    // --- Delete button ---
    var deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn--icon todo__btn-delete';
    deleteBtn.textContent = 'Delete';
    deleteBtn.setAttribute('aria-label', 'Delete task: ' + task.label);
    deleteBtn.addEventListener('click', function () {
      deleteTask(task.id);
    });

    // Focusout on edit input → auto-cancel (Req 7.7)
    // Use a small timeout so that clicks on saveBtn / cancelBtn fire first
    editInput.addEventListener('focusout', function () {
      setTimeout(function () {
        // Only cancel if still in edit mode (saveBtn is visible means edit is active)
        if (!saveBtn.hidden) {
          cancelEdit(task.id);
        }
      }, 150);
    });

    // Prevent save/cancel buttons from stealing focus before focusout fires
    saveBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
    cancelBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });

    li.appendChild(checkbox);
    li.appendChild(labelSpan);
    li.appendChild(editInput);
    li.appendChild(editError);
    li.appendChild(editBtn);
    li.appendChild(saveBtn);
    li.appendChild(cancelBtn);
    li.appendChild(deleteBtn);

    return li;
  }

  /**
   * Switch a task item into edit mode.
   * @param {string} id
   * @param {HTMLLIElement} li
   * @param {HTMLSpanElement} labelSpan
   * @param {HTMLInputElement} editInput
   * @param {HTMLSpanElement} editError
   * @param {HTMLButtonElement} editBtn
   * @param {HTMLButtonElement} saveBtn
   * @param {HTMLButtonElement} cancelBtn
   */
  function _activateEdit(id, li, labelSpan, editInput, editError, editBtn, saveBtn, cancelBtn) {
    // Find current label from in-memory state (authoritative)
    var task = _tasks.find(function (t) { return t.id === id; });
    if (!task) { return; }

    editInput.value = task.label;
    editError.textContent = '';
    editError.hidden = true;

    labelSpan.hidden = true;
    editInput.hidden = false;
    editBtn.hidden = true;
    saveBtn.hidden = false;
    cancelBtn.hidden = false;

    editInput.focus();
    editInput.select();
  }

  /**
   * Attempt to confirm an in-progress edit.
   * Called by Save button click.
   * @param {string} id
   * @param {string} rawValue
   * @param {HTMLSpanElement} editError
   */
  function _confirmEdit(id, rawValue, editError) {
    var trimmed = rawValue.trim();

    if (trimmed.length === 0) {
      editError.textContent = 'Task label cannot be empty.';
      editError.hidden = false;
      return;
    }

    if (isDuplicate(trimmed, id)) {
      editError.textContent = 'A task with that name already exists.';
      editError.className = 'validation-error validation-warning todo__edit-error';
      editError.hidden = false;
      return;
    }

    editTask(id, trimmed);
  }

  // ----- Public operations -----

  /**
   * Add a new task.
   * Validates: non-empty, non-duplicate.
   * On success: push task, persist, re-render, clear input.
   * On failure: show inline error/warning.
   * @param {string} label  Raw value from the input field.
   */
  function addTask(label) {
    var trimmed = (label || '').trim();

    if (trimmed.length === 0) {
      _showAddMessage('Please enter a task.', 'error');
      return;
    }

    if (isDuplicate(trimmed)) {
      _showAddMessage('A task with that name already exists.', 'warning');
      return;
    }

    var task = {
      id:        generateId(),
      label:     trimmed,
      completed: false,
      createdAt: Date.now()
    };

    _tasks.push(task);
    _persist();
    _clearAddMessage();

    if (_inputEl) {
      _inputEl.value = '';
    }

    var currentOrder = _sortEl ? _sortEl.value : 'newest';
    renderList(currentOrder);
  }

  /**
   * Update a task's label atomically.
   * If any step fails, the original task state is preserved.
   * @param {string} id
   * @param {string} newLabel  Already-trimmed new label.
   */
  function editTask(id, newLabel) {
    var index = _tasks.findIndex(function (t) { return t.id === id; });
    if (index === -1) { return; }

    var original = _tasks[index];

    // Atomically update — keep a snapshot for rollback
    var snapshot = {
      id:        original.id,
      label:     original.label,
      completed: original.completed,
      createdAt: original.createdAt
    };

    try {
      _tasks[index] = {
        id:        original.id,
        label:     newLabel,
        completed: original.completed,
        createdAt: original.createdAt
      };
      _persist();
    } catch (e) {
      // Rollback on any failure (Req 7.3)
      _tasks[index] = snapshot;
      return;
    }

    var currentOrder = _sortEl ? _sortEl.value : 'newest';
    renderList(currentOrder);
  }

  /**
   * Cancel an in-progress edit, restoring the original label in the DOM
   * without saving any changes.
   * @param {string} id
   */
  function cancelEdit(id) {
    // Re-render the whole list — this restores all DOM state to match
    // the authoritative in-memory _tasks array (which was never changed)
    var currentOrder = _sortEl ? _sortEl.value : 'newest';
    renderList(currentOrder);
  }

  /**
   * Flip the completed state of a task, persist, and re-render.
   * @param {string} id
   */
  function toggleComplete(id) {
    var task = _tasks.find(function (t) { return t.id === id; });
    if (!task) { return; }
    task.completed = !task.completed;
    _persist();
    var currentOrder = _sortEl ? _sortEl.value : 'newest';
    renderList(currentOrder);
  }

  /**
   * Remove a task from the list, persist, and re-render.
   * @param {string} id
   */
  function deleteTask(id) {
    _tasks = _tasks.filter(function (t) { return t.id !== id; });
    _persist();
    var currentOrder = _sortEl ? _sortEl.value : 'newest';
    renderList(currentOrder);
  }

  /**
   * Initialise the TodoList module:
   *   - Resolve DOM references
   *   - Load persisted tasks from LocalStorage (default [])
   *   - Wire event listeners
   *   - Render with default sort order ("newest")
   * Requirements 6.1, 6.6
   */
  function init() {
    _formEl   = document.getElementById('todo-add-form');
    _inputEl  = document.getElementById('todo-input');
    _errorEl  = document.getElementById('todo-error');
    _listEl   = document.getElementById('todo-list-container');
    _sortEl   = document.getElementById('todo-sort');

    // Load persisted tasks; fall back to empty array on any invalid value
    var stored = Dashboard.Storage.get(STORAGE_KEY);
    _tasks = Array.isArray(stored) ? stored : [];

    // Wire add-form submit (Req 6.1, 6.2, 6.3, 6.4, 6.5)
    if (_formEl) {
      _formEl.addEventListener('submit', function (e) {
        e.preventDefault();
        addTask(_inputEl ? _inputEl.value : '');
      });
    }

    // Clear inline error/warning when the user starts typing again
    if (_inputEl) {
      _inputEl.addEventListener('input', function () {
        _clearAddMessage();
      });
    }

    // Wire sort control change (Req 9.2) — full implementation expanded in Task 14
    if (_sortEl) {
      _sortEl.addEventListener('change', function () {
        renderList(_sortEl.value);
      });
    }

    // Initial render with default "newest" sort order (Req 6.6, 9.5)
    renderList('newest');
  }

  return {
    init,
    // Expose internals for testing
    addTask,
    editTask,
    cancelEdit,
    toggleComplete,
    deleteTask,
    generateId,
    isDuplicate,
    getSortedTasks,
    renderList,
    /** @returns {Array} read-only snapshot of in-memory tasks */
    getTasks: function () { return _tasks.slice(); }
  };
}());


/* =========================================================
   QuickLinks Module
   ========================================================= */
Dashboard.QuickLinks = (function () {

  /**
   * @typedef {{ id: string, label: string, url: string }} Link
   */

  /** @type {Link[]} */
  var _links = [];

  // ----- Storage key -----
  var STORAGE_KEY = 'dashboard_links';

  // ----- Cached DOM references -----
  var _form;
  var _labelInput;
  var _urlInput;
  var _errorEl;
  var _container;

  // ----- Private helpers -----

  /**
   * Generate a unique opaque ID.
   * @returns {string}
   */
  function _generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  /**
   * Persist the current in-memory links array to LocalStorage.
   */
  function _persist() {
    Dashboard.Storage.set(STORAGE_KEY, _links);
  }

  /**
   * Show an inline validation error on the add-form error element.
   * @param {string} message
   */
  function _showError(message) {
    if (!_errorEl) { return; }
    _errorEl.textContent = message;
    _errorEl.hidden = false;
    _errorEl.className = 'validation-error';
  }

  /**
   * Clear the add-form error element.
   */
  function _clearError() {
    if (!_errorEl) { return; }
    _errorEl.textContent = '';
    _errorEl.hidden = true;
  }

  // ----- Public functions -----

  /**
   * Validate a URL string using the URL constructor.
   * Requires http: or https: scheme, and a hostname that either contains
   * a dot (real domain) or is exactly "localhost".
   * @param {string} url
   * @returns {boolean}
   */
  function validateUrl(url) {
    try {
      var parsed = new URL(url);
      // Must use http or https scheme
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return false;
      }
      // Hostname must look like a real domain (contains a dot) or be localhost
      var host = parsed.hostname;
      if (host !== 'localhost' && host.indexOf('.') === -1) {
        return false;
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * Normalise a URL by prepending "https://" when no http(s) scheme is present.
   * Only prepends when the input looks like a real domain (contains a dot or is localhost).
   * Re-validates after prepending; returns normalised URL if valid, else original string.
   * @param {string} url
   * @returns {string}
   */
  function normaliseUrl(url) {
    var trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    // Only auto-prepend https:// if the bare input looks like a real hostname
    // (contains a dot or is localhost) — prevents "abc" or "!!!" from passing
    var looksLikeDomain = trimmed === 'localhost' || trimmed.indexOf('.') !== -1;
    if (!looksLikeDomain) {
      return trimmed; // return as-is; validateUrl will reject it
    }
    var candidate = 'https://' + trimmed;
    if (validateUrl(candidate)) {
      return candidate;
    }
    return trimmed;
  }

  /**
   * Render the full links list from in-memory state.
   */
  function renderLinks() {
    if (!_container) { return; }
    _container.innerHTML = '';

    if (_links.length === 0) {
      var empty = document.createElement('p');
      empty.className = 'links__empty';
      empty.textContent = 'No links saved yet.';
      _container.appendChild(empty);
      return;
    }

    _links.forEach(function (link) {
      var item = document.createElement('div');
      item.className = 'links__item';
      item.dataset.id = link.id;

      // Clickable link button
      var anchor = document.createElement('a');
      anchor.href = link.url;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.className = 'btn btn--link';
      anchor.textContent = link.label;
      anchor.setAttribute('aria-label', 'Open ' + link.label + ' in a new tab');

      // Delete button
      var deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn btn--delete';
      deleteBtn.textContent = 'Delete';
      deleteBtn.setAttribute('aria-label', 'Delete link: ' + link.label);
      deleteBtn.addEventListener('click', function () {
        deleteLink(link.id);
      });

      item.appendChild(anchor);
      item.appendChild(deleteBtn);
      _container.appendChild(item);
    });
  }

  /**
   * Add a new link after validating label and URL.
   * @param {string} label
   * @param {string} url
   */
  function addLink(label, url) {
    _clearError();

    var trimmedLabel = label.trim();
    var trimmedUrl   = url.trim();

    // Validate label
    if (trimmedLabel.length === 0) {
      _showError('Link label cannot be empty.');
      return;
    }

    // Validate URL — non-empty check first
    if (trimmedUrl.length === 0) {
      _showError('URL cannot be empty.');
      return;
    }

    // Normalise URL (prepend https:// if no scheme)
    var normalisedUrl = normaliseUrl(trimmedUrl);

    // Validate normalised URL
    if (!validateUrl(normalisedUrl)) {
      _showError('Please enter a valid URL starting with http:// or https:// (e.g. https://example.com).');
      return;
    }

    /** @type {Link} */
    var newLink = {
      id:    _generateId(),
      label: trimmedLabel,
      url:   normalisedUrl
    };

    _links.push(newLink);
    _persist();
    renderLinks();

    // Clear inputs
    if (_labelInput) { _labelInput.value = ''; }
    if (_urlInput)   { _urlInput.value = ''; }
    if (_labelInput) { _labelInput.focus(); }
  }

  /**
   * Remove a link by ID, then persist and re-render.
   * @param {string} id
   */
  function deleteLink(id) {
    _links = _links.filter(function (l) { return l.id !== id; });
    _persist();
    renderLinks();
  }

  /**
   * Initialise the QuickLinks module: cache DOM, load storage, render, wire events.
   */
  function init() {
    _form       = document.getElementById('links-add-form');
    _labelInput = document.getElementById('link-label-input');
    _urlInput   = document.getElementById('link-url-input');
    _errorEl    = document.getElementById('links-error');
    _container  = document.getElementById('links-container');

    // Load persisted links (default to empty array)
    var stored = Dashboard.Storage.get(STORAGE_KEY);
    _links = (Array.isArray(stored)) ? stored : [];

    renderLinks();

    // Wire form submission
    if (_form) {
      _form.addEventListener('submit', function (e) {
        e.preventDefault();
        addLink(
          _labelInput ? _labelInput.value : '',
          _urlInput   ? _urlInput.value   : ''
        );
      });
    }
  }

  return {
    init,
    addLink,
    deleteLink,
    validateUrl,
    normaliseUrl,
    renderLinks,
    /** @returns {Link[]} read-only snapshot of in-memory links */
    getLinks: function () { return _links.slice(); }
  };
}());


/* =========================================================
   Orchestrator — DOMContentLoaded
   ========================================================= */
document.addEventListener('DOMContentLoaded', function () {
  
  // 2. Initialise modules in dependency order
  Dashboard.Greeting.init();
  Dashboard.FocusTimer.init();
  Dashboard.TodoList.init();
  Dashboard.QuickLinks.init();
});
