# StudyFlix Evaluation II: Implementation and Viva Guide

## A. Implemented features

| Feature | User problem addressed | Main files |
|---|---|---|
| Not Found route | Unknown URLs previously rendered a blank page. | `src/App.jsx`, `src/pages/NotFound.jsx`, `src/styles/not-found.css` |
| Syllabus-based Progress | Learners could not see checklist completion outside a course. | `src/pages/Progress.jsx`, `src/utils/learningProgress.js`, `src/styles/progress.css` |
| Learning Dashboard | The previous page was only a module-link hub. | `src/pages/Dashboard.jsx`, `src/utils/learningProgress.js`, `src/styles/dashboard.css` |
| Isolated Admin prototype | There was no content-catalogue demonstration. | `src/pages/Admin.jsx`, `src/utils/adminDemoCatalog.js`, `src/styles/admin.css`, `src/App.jsx` |
| Mobile navigation and course layout | Shared links were hidden on narrow screens and the course layout could overflow. | `src/components/Navbar.jsx`, `src/styles/learning.css` |
| Resume destination | Opening a course did not update the existing last-active course field. | `src/pages/Course.jsx`, `src/utils/progressStorage.js` |
| Track-aware chapters | Chapter timestamps were displayed against alternate videos without a matching timestamp map. | `src/pages/Course.jsx`, `src/styles/learning.css` |
| Lint cleanup | ESLint reported 12 errors in two state effects and five timestamp classifiers. | `src/components/SyllabusChecklist.jsx`, `src/pages/Course.jsx`, `src/data/*Timestamps.js` |

The Paper/Screen theme state, tokens, texture assets, and ThemeProvider were preserved.
The new pages use the existing CSS custom properties and ThemeToggle. The current integration also includes the teammate Auth/Settings flow and TeamMatch request/chat additions; these remain browser-local demonstrations.

## B. React concepts actually used

### 1. Functional components, props, and composition

- **Where:** `src/pages/Dashboard.jsx`, `src/pages/Progress.jsx`, `src/pages/Admin.jsx`, `src/pages/NotFound.jsx`, `src/components/Navbar.jsx`, `src/components/SyllabusChecklist.jsx`.
- **Problem solved:** Separates page responsibilities while reusing navigation and checklist UI.
- **How it works:** Pages compose shared components. `Course` passes `courseId` to `SyllabusChecklist`; `Navbar` and `ThemeToggle` are reused without duplicating theme behavior.
- **Why chosen:** The project already follows component-based React. No extra UI framework is needed.
- **Faculty explanation (30–60 seconds):** “StudyFlix is organized as functional React components. Pages own the layout for a user journey, while shared components such as the navigation and syllabus checklist are composed where needed. Data that a child needs is passed through props—for example, the course ID tells the checklist which syllabus and localStorage key to display. This keeps the UI reusable without introducing another state-management library.”
- **Demonstration:** Open a course, expand a syllabus module, then open Dashboard and Progress; point out that the shared navigation remains consistent and the checklist receives the selected course ID.
- **Viva question:** *Why pass `courseId` as a prop?* **Answer:** The checklist is reusable for multiple courses. The prop identifies the correct course definition and its course-specific persisted checklist.

### 2. Local state and controlled form inputs

- **Where:** `src/pages/Admin.jsx`.
- **Problem solved:** The demo catalogue needs editable search, filters, and create/edit form values.
- **How it works:** `useState` stores the form fields, search string, category filter, selected edit ID, feedback, and catalogue records. Inputs use `value` and `onChange`, so React state is the source of truth for the form.
- **Why chosen:** These are page-specific interface states; they do not need to be global.
- **Faculty explanation:** “The Admin prototype uses local component state for the form and catalogue view. Each input is controlled: its displayed value comes from React state, and each change updates that state. Submitting validates the values and writes a new catalogue snapshot to a dedicated localStorage key. This is intentionally a browser demo, not a server-backed admin system.”
- **Demonstration:** Create a demo entry, edit it, filter it by search, cancel a delete confirmation, then confirm a delete.
- **Viva question:** *Why not put this form state in Context?* **Answer:** No other route needs the unfinished form values. Keeping transient state local reduces coupling; only the saved demo catalogue is persisted.

### 3. Derived state and list filtering

- **Where:** `src/utils/learningProgress.js`, `src/pages/Dashboard.jsx`, `src/pages/Progress.jsx`, `src/pages/Admin.jsx`.
- **Problem solved:** Avoids storing totals and percentages separately, which could become inconsistent with checklist records.
- **How it works:** The progress utility counts eligible syllabus topics and checked topic keys, then calculates percentages. Dashboard and Progress consume the same snapshot. Admin uses `useMemo` to derive category options and filtered results from the catalogue, search term, and category filter.
- **Why chosen:** These values are calculations over source data, not independent user-editable state.
- **Faculty explanation:** “StudyFlix derives progress from the syllabus topic list and the saved checked-topic map. The denominator is the number of topics actually present in each course, and the numerator includes only matching keys whose value is true. Both Dashboard and Progress call the same utility, so their totals agree without saving duplicate percentages.”
- **Demonstration:** Mark all topics in a course, open Progress, and compare the course total and overall total with Dashboard.
- **Viva question:** *How is division by zero handled?* **Answer:** A course with no eligible topics receives zero percent, and the overall percentage is zero when the combined topic count is zero.

### 4. Effects and browser storage synchronization

- **Where:** `src/pages/Course.jsx`, `src/pages/Dashboard.jsx`, `src/pages/Progress.jsx`, `src/utils/progressStorage.js`.
- **Problem solved:** Course visits and browser-tab changes need to be synchronized with persisted data.
- **How it works:** Course uses an effect to update the existing `lastActiveCourseId` field when its route changes. Dashboard and Progress refresh their snapshots on window focus and on the browser `storage` event. SyllabusChecklist writes checked topics to its existing per-course localStorage key.
- **Why chosen:** localStorage and browser events are external systems, so Effects are appropriate for synchronization.
- **Faculty explanation:** “The checklist is persisted by course under the existing `studyflix_syllabus_<courseId>` key. Progress reads those same keys instead of maintaining another progress store. When a course route opens, an Effect updates the existing last-active-course metadata. Dashboard and Progress also refresh when focus returns or another browser tab changes storage.”
- **Demonstration:** Check a topic, navigate to Progress, refresh, then open another course and return to Learning to see its Resume link update.
- **Viva question:** *Does the browser `storage` event fire in the same tab that changed localStorage?* **Answer:** No. In the same tab, navigation remounts the destination page and it reads storage again. The event is useful for changes from another browsing context.

### 5. Context API for shared theme state

- **Where:** `src/context/ThemeProvider.jsx`, `src/context/themeContext.js`, `src/context/useTheme.js`, `src/components/ThemeToggle.jsx`.
- **Problem solved:** All routes need one consistent Paper/Screen selection and DOM theme.
- **How it works:** ThemeProvider exposes `theme` and `toggleTheme`; it writes the theme to `document.documentElement.dataset.theme` and localStorage. Components consume the same context through `useTheme`.
- **Why chosen:** Theme is shared across routes and existing Context infrastructure is already in place.
- **Faculty explanation:** “The Paper/Screen theme is global because it affects the whole application. ThemeProvider owns the single theme state, persists it in localStorage, and sets a data attribute on the root HTML element. CSS selectors use that attribute to choose the existing tokens and texture. This avoids separate page-level theme states.”
- **Demonstration:** Toggle Paper and Screen on Dashboard, then navigate to Progress, Admin, and an unknown route; confirm the selected theme and texture remain.
- **Viva question:** *Why use a root data attribute as well as React Context?* **Answer:** Context lets React controls read and update theme state; the root attribute lets CSS apply theme-wide variables and assets without passing theme props through every styled element.

### 6. Routing and route fallback

- **Where:** `src/App.jsx`, `src/pages/NotFound.jsx`, `src/pages/Course.jsx`.
- **Problem solved:** Unknown URLs previously matched no route and displayed a blank screen.
- **How it works:** React Router maps valid paths to their pages and the final `path="*"` route renders a 404 page. Course IDs continue to use the existing route parameter.
- **Why chosen:** React Router is already the project router; the fallback does not redirect or capture explicit routes.
- **Faculty explanation:** “The app uses React Router’s route table. Specific paths are declared first, then a wildcard route handles anything unmatched. The Not Found page explains the problem and gives two valid links. It preserves the requested URL so the user can see that the address was not found.”
- **Demonstration:** Open a valid course directly, refresh it, then visit `/route-does-not-exist` and follow each recovery link.
- **Viva question:** *Why keep the wildcard route last?* **Answer:** It is the general fallback. Keeping it after explicit routes makes the route intent clear and prevents it from taking precedence over valid paths.

### 7. Forms, validation, and confirmation

- **Where:** `src/pages/Admin.jsx`.
- **Problem solved:** Catalogue entries should not be saved with missing required fields, and deletion should be deliberate.
- **How it works:** The form uses native required controls plus a trimming check before save. Delete uses the browser confirmation dialog. Success and storage failures are announced in a status or alert region.
- **Why chosen:** This is a small local demo, so native validation and confirmation are adequate without adding a modal or form library.
- **Faculty explanation:** “The demo editor is a controlled form. Required attributes provide browser validation, and the submit handler trims values before accepting them. Delete asks for confirmation. Feedback is presented in an accessible live status region. These interactions affect only the separate demo catalogue.”
- **Demonstration:** Submit an incomplete form, add a valid entry, dismiss a delete confirmation, then accept it.
- **Viva question:** *Is the browser confirmation an application modal?* **Answer:** No. It is the browser’s native confirmation dialog; this project does not implement a reusable custom modal component.

## C. CSS and UI concepts

- **CSS custom properties:** Existing tokens such as `--bg`, `--text`, `--surface`, `--accent`, `--muted`, `--font-display`, and spacing variables are defined in `src/styles/design-system.css`. New page styles consume them rather than creating a second theme system.
- **Theme selectors and cascade:** `:root[data-theme="paper"]` and `:root[data-theme="screen"]` provide the existing variable values and texture URLs. Components inherit these values through the cascade.
- **Responsive media queries:** `src/styles/learning.css`, `src/styles/dashboard.css`, `src/styles/progress.css`, and `src/styles/admin.css` adapt layout at narrow and tablet breakpoints. The Course grid uses zero-minimum grid tracks and its video-option grid adapts to available width instead of hiding overflow.
- **Flexbox and Grid:** Flexbox is used for navigation, action groups, and row alignment. Grid is used for course cards, progress rows, and the Admin workspace.
- **Component/shared styling:** `src/styles/learning.css` styles shared navigation and Learning/Course components. Page-specific styles live in dashboard, progress, admin, and not-found stylesheets.
- **Focus and accessible interaction:** The existing design system defines `:focus-visible`. New interactive controls use semantic buttons/links, labels, accessible progress-bar names and values, and 44px minimum touch targets where implemented.

## D. State and data flow

1. The canonical course definitions and modules come from `src/data/coursesData.js`.
2. SyllabusChecklist stores a checked-topic object under `studyflix_syllabus_<courseId>`. Keys follow the existing `<moduleId>-<topic>` format.
3. `getLearningProgressSnapshot` enumerates actual topics from each course, reads that same object, ignores stale keys, counts only `true` entries, and computes per-course and aggregate percentages. Malformed storage is reported and excluded rather than silently counted as complete.
4. Dashboard and Progress call the same snapshot function. Their displayed percentage is based on syllabus checklist completion, not video watch time, study hours, grades, or streaks.
5. Course visits update `lastActiveCourseId` through the existing `studyflix_learning_progress_v1` progress record. Dashboard and Learning use that value for continuation, with the first incomplete course as a fallback.
6. Theme state remains in ThemeProvider and `studyflix-theme`.
7. Admin records use a separate `studyflix_admin_demo_catalog_v1` key. The initial Admin catalogue is a copied view of course metadata. Create, edit, and delete operations never write to `coursesData.js`, the Learning data model, or checklist progress.
8. Empty course data and zero-topic denominators produce zero progress. Invalid saved checklist data produces an explicit warning. Admin storage failures produce an error message and do not update the displayed catalogue.

## E. Admin architecture and limitations

- `/admin` renders a distinct Admin prototype layout with links back to Dashboard and Learning.
- Its catalogue supports search, category filtering, create, edit, and confirmed delete.
- Initial records are copied from course metadata; subsequent changes are saved in the browser’s separate Admin demo key.
- The Admin prototype does **not** modify the canonical Learning catalogue.
- The route is not protected. Authentication in this repository is mock-only, and no server authorization, API, or database contract was found.
- LocalStorage persistence is browser-local and can be changed by the user. It is not production content management or secure role authorization.
- A production Admin system requires a backend, authenticated server-side role checks, API contracts, durable storage, and server-side validation.

## F. Technical limitations

### Implemented and browser-verified

- 404 fallback and recovery links.
- Checklist-derived Progress and Dashboard totals.
- Checklist persistence after reload and completion reversal.
- Continue-course selection after visiting another course.
- Timestamp search/seeking stays available on the mapped track; alternate tracks explain that their own chapter map is not provided.
- Isolated Admin demo CRUD, filtering, and delete confirmation.
- Paper and Screen texture persistence on Dashboard, Progress, Admin, and 404.
- No document-level horizontal overflow on the tested route/viewport matrix.
- ESLint and production build pass after the changes.

### Existing and unchanged

- Authentication remains a mock flow; profile and preference state are browser-local rather than server-backed.
- TeamMatch uses local student data and persists sent requests and chat messages in localStorage; it is not a real-time or server-backed chat.
- Settings has tabs, a timed in-app toast, a confirmation modal, and a theme selector wired to the existing global ThemeContext. These features do not imply server persistence.
- Onboarding remains a placeholder.
- External YouTube playback could not be verified in the browser; requests were aborted during navigation and Chromium reported the existing `web-share` feature warning.
- Alternate video tracks do not currently have their own timestamp datasets; their UI now clearly indicates that chapters are available on the mapped track instead of seeking the wrong video.
- The iframe belongs to the Course route, not the Learning listing. Git history attributes its introduction to `dc388cd`; playback availability remains unverified.

### Not implemented

- REST API / Fetch / Axios, server persistence, server-side authentication, secure role authorization, chat backend, pagination, infinite scroll, debounce, shared toast system, or study-time tracking.
- No automated test script or test suite exists in `package.json`.

## G. Syllabus mapping

| Syllabus concept | Existing or newly implemented | Exact file(s) | Practical use in StudyFlix | How to demonstrate |
|---|---|---|---|---|
| Functional components, props, composition | Existing and extended | `src/pages/Dashboard.jsx`, `src/pages/Progress.jsx`, `src/components/Navbar.jsx`, `src/components/SyllabusChecklist.jsx` | Pages compose reusable navigation and course-specific checklist UI. | Open a course and observe the checklist and shared navigation. |
| `useState` / local state | Existing and extended | `src/pages/Admin.jsx`, `src/components/SyllabusChecklist.jsx` | Form values, filters, catalogue, and checklist interaction. | Type into Admin form and toggle checklist topics. |
| `useEffect` | Existing and extended | `src/pages/Course.jsx`, `src/pages/Dashboard.jsx`, `src/pages/Progress.jsx`, `src/context/ThemeProvider.jsx` | Synchronize active course, browser events, and theme with external browser storage/DOM. | Open another course and return; toggle theme and reload. |
| Derived state | Newly implemented | `src/utils/learningProgress.js` | Derives topic totals/percentages from real syllabus definitions and saved checks. | Mark a topic and compare Dashboard with Progress. |
| Context API | Existing, preserved | `src/context/ThemeProvider.jsx`, `src/context/useTheme.js` | Shared Paper/Screen theme state. | Toggle theme on one route and navigate to another. |
| Local vs global state | Existing and extended | `src/pages/Admin.jsx`, `src/context/ThemeProvider.jsx` | Admin editing stays local; theme is global. | Compare route-local form state with shared theme behavior. |
| Forms and validation | Newly implemented for demo Admin | `src/pages/Admin.jsx` | Controlled create/edit form with required fields and trimmed values. | Submit empty and valid forms. |
| Reusable form inputs | Not implemented as a shared component | `src/pages/Admin.jsx` | Admin fields are native controls local to this one form. | Inspect the controlled fields; do not claim a reusable input abstraction. |
| Modals | Settings includes an in-app confirmation modal; Admin delete uses browser `confirm`. | `src/pages/Settings.jsx`, `src/pages/Admin.jsx` | Destructive profile actions can be cancelled or confirmed; Admin remains a small demo. | Cancel and confirm each deletion flow. |
| Tabs and dropdowns | Settings tabs and native selects are present; Learning and TeamMatch have filters. | `src/pages/Settings.jsx`, `src/pages/Learning.jsx`, `src/pages/TeamMatch.jsx` | Show local selection driving the visible section or result set. | Switch tabs and filter options, including empty results. |
| Toast notifications | Settings has a timed in-app toast; other pages use local inline feedback. | `src/pages/Settings.jsx`, `src/pages/Admin.jsx`, `src/pages/TeamMatch.jsx` | Explain where feedback is centralized versus local to a page. | Trigger success and error feedback and verify it is announced. |
| Search and filtering | Existing and extended | `src/pages/Learning.jsx`, `src/pages/Course.jsx`, `src/pages/Admin.jsx` | Learning categories, course timestamp search, and Admin catalogue search/filter. | Filter courses or search the Admin catalogue. |
| Sorting | Not implemented | — | No sorting control or sort state is present. | Do not claim sorting during the demonstration. |
| REST API / Fetch / Axios | Not implemented | — | Course content is local JavaScript data; no backend request is made. | Explain that no network data layer exists. |
| Loading, retry, and network error handling | Not implemented for API requests | — | There are no API requests to load or retry. Storage errors are surfaced separately. | Show Admin storage warning only if browser storage is unavailable. |
| Pagination / infinite scrolling | Not implemented | — | The current local catalogue is small and displayed in full. | Do not claim these concepts are present. |
| Debouncing | Not implemented | — | Search filters as input changes; it is not debounced. | Explain the current immediate filtering behavior. |
| CRUD workflows | Newly implemented only for isolated Admin demo records | `src/pages/Admin.jsx`, `src/utils/adminDemoCatalog.js` | Local create/read/update/delete without changing canonical course content. | Create, edit, and confirm/cancel delete in Admin demo. |
| React Router and 404 fallback | Existing and extended; unknown course IDs also render the 404 page. | `src/App.jsx`, `src/pages/Course.jsx`, `src/pages/NotFound.jsx` | Direct routes and explicit unmatched-route recovery. | Open a valid course, `/course/not-a-course`, and an unknown URL. |
| CSS variables and responsive layout | Existing and extended | `src/styles/design-system.css`, `src/styles/learning.css`, `src/styles/dashboard.css`, `src/styles/progress.css`, `src/styles/admin.css` | Shared themes and responsive page layouts. | Toggle themes and inspect the same page at mobile and desktop widths. |
