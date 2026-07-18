# Requirements Document

## Introduction

The Todo Life Dashboard is a standalone, client-side web application built with HTML, CSS, and Vanilla JavaScript. It provides a personal productivity hub accessible from any modern browser without requiring a backend. All user data is persisted via the browser's Local Storage. The dashboard is composed of four core sections: a Greeting section with time/date display and theme toggle, a Focus Timer based on the Pomodoro technique, a To-Do List for task management, and a Quick Links panel for bookmarking favourite websites.

## Glossary

- **Dashboard**: The single-page web application described in this document.
- **User**: The person interacting with the Dashboard through a modern web browser.
- **LocalStorage**: The browser's `window.localStorage` API used to persist data client-side.
- **Greeting_Section**: The top area of the Dashboard displaying time, date, and a personalised greeting.
- **Focus_Timer**: The Pomodoro-style countdown timer component of the Dashboard.
- **Todo_List**: The task management component of the Dashboard.
- **Quick_Links**: The bookmarks/favourite-links component of the Dashboard.
- **Task**: A single to-do item stored in the Todo_List, consisting of a text label and a completion state.
- **Link**: A Quick Links entry consisting of a display label and a URL.
- **Pomodoro_Duration**: The configurable countdown duration for the Focus_Timer, expressed in whole minutes.
- **Theme**: The visual colour scheme of the Dashboard, either Light or Dark.
- **Active_Timer**: A Focus_Timer that is currently counting down.
- **Completed_Task**: A Task whose completion state is marked as done.
- **Duplicate_Task**: A Task whose text label, after trimming leading/trailing whitespace and case-normalisation, matches an existing Task already present in the Todo_List.

---

## Requirements

### Requirement 1: Display Current Time and Date

**User Story:** As a User, I want to see the current time and date at the top of the Dashboard, so that I can stay oriented without checking another application.

#### Acceptance Criteria

1. THE Greeting_Section SHALL display the current local time in HH:MM:SS format, where HH is zero-padded hours (00–23), MM is zero-padded minutes (00–59), and SS is zero-padded seconds (00–59).
2. THE Greeting_Section SHALL display the current local date as the full weekday name, followed by the day of the month (without leading zero), followed by the full month name, followed by the four-digit year (e.g., "Monday, 14 July 2025").
3. WHILE the Dashboard is open, THE Greeting_Section SHALL update the displayed time once per second using `setInterval` or an equivalent recurring mechanism.
4. WHILE the Dashboard is open, THE Greeting_Section SHALL update the displayed date when the calendar day changes, without requiring a page reload.

---

### Requirement 2: Personalised Time-Based Greeting

**User Story:** As a User, I want to see a greeting that addresses me by name and reflects the time of day, so that the Dashboard feels personal and contextually relevant.

#### Acceptance Criteria

1. WHEN the local hour is between 05:00 and 11:59 inclusive, THE Greeting_Section SHALL display "Good morning, [name]".
2. WHEN the local hour is between 12:00 and 17:59 inclusive, THE Greeting_Section SHALL display "Good afternoon, [name]".
3. WHEN the local hour is between 18:00 and 21:59 inclusive, THE Greeting_Section SHALL display "Good evening, [name]".
4. WHEN the local hour is between 22:00 and 04:59 inclusive, THE Greeting_Section SHALL display "Good night, [name]".
5. WHEN no custom name has been saved, THE Greeting_Section SHALL substitute "there" in place of [name] (e.g., "Good morning, there").
6. WHEN the User submits a non-empty name (after trimming leading and trailing whitespace) of at most 100 characters via the name-input field, THE Greeting_Section SHALL persist the trimmed name to LocalStorage and update the greeting display within one second.
7. WHEN the Dashboard is loaded and a name exists in LocalStorage, THE Greeting_Section SHALL populate the name-input field with the stored name and display it in the greeting.
8. WHEN the User submits an empty or whitespace-only value in the name-input field, THE Greeting_Section SHALL remove any stored name from LocalStorage and revert the greeting to use "there" as the display name.
9. WHILE the Dashboard is open, WHEN the local hour crosses a time-of-day boundary (e.g., 11:59 to 12:00), THE Greeting_Section SHALL update the greeting phrase within one second of the boundary crossing.

---

### Requirement 3: Light/Dark Mode Toggle

**User Story:** As a User, I want to switch between a light and a dark colour scheme, so that I can choose the visual style that suits my environment.

#### Acceptance Criteria

1. THE Dashboard SHALL provide a toggle control labelled with the name of the currently inactive theme (i.e., when Light Theme is active the control label SHALL read "Dark", and when Dark Theme is active the control label SHALL read "Light").
2. WHEN the User activates the theme toggle, THE Dashboard SHALL switch the active Theme to the opposite Theme.
3. WHEN the User activates the theme toggle, THE Dashboard SHALL persist the selected Theme to LocalStorage as the string value "light" or "dark".
4. WHEN the Dashboard is loaded and the LocalStorage theme value is exactly "light" or "dark", THE Dashboard SHALL apply that stored Theme before rendering any interactive elements.
5. WHEN the Dashboard is loaded and no Theme preference exists in LocalStorage, THE Dashboard SHALL apply the Light Theme by default.
6. IF the stored Theme preference in LocalStorage is any value other than "light" or "dark", THEN THE Dashboard SHALL fall back to the Light Theme.
7. WHILE the Dark Theme is active, THE Dashboard SHALL apply a dark background and light foreground colour palette to all visible elements.
8. WHILE the Light Theme is active, THE Dashboard SHALL apply a light background and dark foreground colour palette to all visible elements.

---

### Requirement 4: Focus Timer — Core Countdown

**User Story:** As a User, I want a Pomodoro-style focus timer with start, stop, and reset controls, so that I can work in structured time blocks to improve focus.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialise with a default Pomodoro_Duration of 25 minutes.
2. THE Focus_Timer SHALL display the remaining time in MM:SS format.
3. WHEN the User activates the Start control, THE Focus_Timer SHALL begin counting down once per second from the current displayed time.
4. WHEN the User activates the Stop control while the Focus_Timer is Active_Timer, THE Focus_Timer SHALL pause the countdown and retain the remaining time.
5. WHEN the User activates the Reset control, THE Focus_Timer SHALL stop any active countdown and restore the display to the current Pomodoro_Duration.
6. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop automatically and attempt to notify the User with a browser notification or an audible alert; IF the notification fails, THEN THE Focus_Timer SHALL continue operating normally without interruption.
7. WHILE the Focus_Timer is an Active_Timer, THE Focus_Timer SHALL disable the Start control and enable the Stop control.
8. WHEN the countdown reaches 00:00 or the User activates the Stop control, THE Focus_Timer SHALL enable the Start control and disable the Stop control.

---

### Requirement 5: Focus Timer — Configurable Duration

**User Story:** As a User, I want to change the Pomodoro duration to a value of my choosing, so that I can adapt the timer to my personal workflow.

#### Acceptance Criteria

1. THE Focus_Timer SHALL provide a numeric input that allows the User to set the Pomodoro_Duration in whole minutes.
2. WHEN the User submits a new Pomodoro_Duration value, THE Focus_Timer SHALL validate that the value is a whole number between 1 and 180 inclusive.
3. WHEN the User submits a valid Pomodoro_Duration, THE Focus_Timer SHALL persist the value to LocalStorage and reset the countdown display to the new duration.
4. IF the User submits a Pomodoro_Duration outside the valid range, THEN THE Focus_Timer SHALL display an inline validation error message and retain the previous duration.
5. WHEN the Dashboard is loaded and a valid Pomodoro_Duration exists in LocalStorage, THE Focus_Timer SHALL initialise with the stored duration.
6. IF the stored Pomodoro_Duration in LocalStorage is absent or invalid, THEN THE Focus_Timer SHALL initialise with the default duration of 25 minutes.

---

### Requirement 6: To-Do List — Adding Tasks

**User Story:** As a User, I want to add tasks to my to-do list, so that I can track work items I need to complete.

#### Acceptance Criteria

1. THE Todo_List SHALL provide a text input field and a submit control for adding new Tasks.
2. WHEN the User submits a non-empty task label, THE Todo_List SHALL add the Task to the list and persist all Tasks to LocalStorage.
3. WHEN the User submits a new Task, THE Todo_List SHALL clear the task input field after the Task is added.
4. IF the User attempts to submit an empty or whitespace-only task label, THEN THE Todo_List SHALL display an inline validation error and not add a Task.
5. IF the User attempts to submit a task label that matches a Duplicate_Task, THEN THE Todo_List SHALL display an inline duplicate-warning message and not add the Task.
6. WHEN the Dashboard is loaded, THE Todo_List SHALL retrieve and render all Tasks previously saved to LocalStorage.

---

### Requirement 7: To-Do List — Editing Tasks

**User Story:** As a User, I want to edit the text of an existing task, so that I can correct mistakes or update task descriptions without deleting and recreating them.

#### Acceptance Criteria

1. THE Todo_List SHALL provide an Edit control for each Task.
2. WHEN the User activates the Edit control for a Task, THE Todo_List SHALL replace the Task's text display with an editable input field pre-populated with the current task label.
3. WHEN the User confirms an edit with a non-empty, non-duplicate label, THE Todo_List SHALL atomically update the Task's text, persist the updated Tasks to LocalStorage, and restore the display view; IF any step fails, THEN THE Todo_List SHALL preserve the original Task state.
4. IF the User confirms an edit with an empty or whitespace-only label, THEN THE Todo_List SHALL display an inline validation error and not save the edit.
5. IF the User confirms an edit with a label that matches a Duplicate_Task (excluding the Task being edited), THEN THE Todo_List SHALL display an inline duplicate-warning message and not save the edit.
6. WHEN the User cancels an edit, THE Todo_List SHALL discard the changes and restore the original task label in the display view.
7. WHEN an edit is in progress and the User moves focus away from the edit input without confirming or cancelling, THE Todo_List SHALL auto-cancel the edit and restore the original task label.

---

### Requirement 8: To-Do List — Completing and Deleting Tasks

**User Story:** As a User, I want to mark tasks as done and delete tasks I no longer need, so that I can manage and clean up my task list.

#### Acceptance Criteria

1. THE Todo_List SHALL provide a completion toggle (e.g., checkbox) for each Task.
2. WHEN the User activates the completion toggle for an incomplete Task, THE Todo_List SHALL mark the Task as a Completed_Task, apply a visual completion style (e.g., strikethrough), and persist the updated state to LocalStorage.
3. WHEN the User activates the completion toggle for a Completed_Task, THE Todo_List SHALL restore the Task to incomplete state, remove the completion style, and persist the updated state to LocalStorage.
4. THE Todo_List SHALL provide a Delete control for each Task.
5. WHEN the User activates the Delete control for a Task, THE Todo_List SHALL remove the Task from the list and persist the updated Tasks to LocalStorage.

---

### Requirement 9: To-Do List — Sorting Tasks

**User Story:** As a User, I want to sort my tasks using different criteria, so that I can view them in the order most useful to me.

#### Acceptance Criteria

1. THE Todo_List SHALL provide a sort control offering the following sort options: Newest First (default), Oldest First, Completed Last, and Alphabetical (A–Z).
2. WHEN the User selects a sort option, THE Todo_List SHALL re-render the task list in the selected order without altering the stored Tasks or persisting the sort selection.
3. WHEN the User selects the "Completed Last" sort option, THE Todo_List SHALL render all incomplete Tasks before all Completed_Tasks.
4. WHEN the User selects the "Newest First" sort option, THE Todo_List SHALL render incomplete Tasks before Completed_Tasks within the chronological order.
5. WHEN the Dashboard is loaded, THE Todo_List SHALL apply the default "Newest First" sort order.

---

### Requirement 10: Quick Links — Adding and Opening Links

**User Story:** As a User, I want to save links to my favourite websites and open them with a single click, so that I can quickly navigate to frequently used pages.

#### Acceptance Criteria

1. THE Quick_Links SHALL provide input fields for a link label and a URL, and a submit control for adding new Links.
2. WHEN the User submits a link label and a valid URL, THE Quick_Links SHALL add the Link, persist all Links to LocalStorage, and render a clickable button for the new Link.
3. WHEN the User activates a Link button, THE Quick_Links SHALL open the associated URL in a new browser tab.
4. IF the User submits a link with an empty label or an empty URL, THEN THE Quick_Links SHALL display an inline validation error and not add the Link.
5. IF the User submits a URL that is malformed and cannot be normalised to a valid URL, THEN THE Quick_Links SHALL display an inline validation error and not add the Link.
6. IF the User submits a URL that does not begin with "http://" or "https://" but is otherwise valid, THEN THE Quick_Links SHALL prepend "https://" to the URL before saving.
7. WHEN the Dashboard is loaded, THE Quick_Links SHALL retrieve and render all Links previously saved to LocalStorage.

---

### Requirement 11: Quick Links — Deleting Links

**User Story:** As a User, I want to remove saved links I no longer need, so that the Quick Links panel stays relevant and uncluttered.

#### Acceptance Criteria

1. THE Quick_Links SHALL provide a Delete control for each saved Link.
2. WHEN the User activates the Delete control for a Link, THE Quick_Links SHALL remove the Link from the panel and persist the updated Links to LocalStorage.

---

### Requirement 12: Data Persistence and Recovery

**User Story:** As a User, I want all my settings and data to be automatically saved, so that I do not lose my tasks, links, or preferences when I close and reopen the browser.

#### Acceptance Criteria

1. THE Dashboard SHALL persist the following data to LocalStorage: user name, Theme preference, Pomodoro_Duration, all Tasks (with labels and completion states), and all Links (with labels and URLs).
2. WHEN the Dashboard is loaded, THE Dashboard SHALL restore all persisted data from LocalStorage before rendering the UI.
3. IF LocalStorage is unavailable or read fails, THEN THE Dashboard SHALL render with default values and display a non-blocking warning message to the User.

---

### Requirement 13: Responsive Layout

**User Story:** As a User, I want the Dashboard to be usable on different screen sizes, so that I can access it on both desktop and smaller viewports.

#### Acceptance Criteria

1. THE Dashboard SHALL use a single CSS file located at `css/styles.css`.
2. THE Dashboard SHALL use a single JavaScript file located at `js/app.js`.
3. THE Dashboard SHALL render all four sections — Greeting_Section, Focus_Timer, Todo_List, and Quick_Links — without horizontal scrolling on all viewport widths.
4. WHILE the viewport width is 768px or greater, THE Dashboard SHALL display sections in a multi-column layout.
5. WHILE the viewport width is below 768px, THE Dashboard SHALL display sections in a single-column stacked layout.
