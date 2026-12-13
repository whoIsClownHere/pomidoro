# Pomodoro Classic

[Запуск и подключение Firebase на русском](docs/START.md) · [Download this branch](https://github.com/whoIsClownHere/pomidoro/archive/refs/heads/productivity-os.zip)

Open `index.html` for local use. To use sync, run `npm start` with Node.js and open [localhost:4173](http://localhost:4173). The static build is included. No dependency installation is needed to run it.

![Classic with sample data](docs/Classic.png)

## Daily planning

- Select a task in Today beside the clock. Choose the linked habit and follow it to its goal. Click the estimate to change a link. On a narrow screen, use Tasks to open the list.
- Start focus to hide the list. Pause to see it again. At completion, the receipt shows the recorded time. Finish task and Undo change the task independently of the session.
- [Goal details](docs/Goal.png) · [Phone](docs/Phone.png)

- Open the panel icon in the top left or press Cmd/Ctrl + K to search.
- Use Today → Customize to move, hide or resize widgets and choose the opening screen. Narrow screens use a single column.
- Add a goal, a daily habit attached to the goal, then a task linked to that habit. Start focus from the row. The selected work is captured when the timer starts. A completed session adds minutes to the linked records once. Tasks and goals stay open until checked manually.
- **Today and Focus** include unscheduled work, overdue items and tasks for today. Completed tasks stay visible on the day you finish them. Use the button after a focus session to finish the linked task or leave it open. Hiding the task panel keeps all tasks.
- **Planner** shows a Monday–Sunday week. Drag a task onto a day, use +1d, or edit its date. The daily estimate sums scheduled tasks. Focused time counts all completed sessions ending on that local day. The completed list also holds undated tasks.
- **Habits** supports selected weekdays, a 28-day calendar and manual corrections. Select a day to edit manual progress. Timed minutes are separate and protected. Off days do not break streaks. Target and schedule edits apply from today. Create a new habit to use a different unit.
- **Goals** tracks outcome milestones independently from task completion and minutes. Mark achievement explicitly.
- **Insights** groups focus time by goal over 7, 30 or 90 days.

### Goals and time blocks

Open a goal to edit its notes and deadline, add milestones, attach tasks and view related habits and focus sessions. Select Edit on a milestone to set its due date and notes. Removing a milestone keeps its tasks. The projection uses the last 28 calendar days, needs at least two dated completions and assumes equal effort per remaining item. It uses milestones if present, otherwise tasks. The result is an estimate for the current plan.

In Planner, choose an hour to create a task. Drag a block to a new time in 15-minute increments or edit the start time and estimated minutes directly. Blocks must end by midnight. A timed task without an estimate defaults to 25 minutes. Overlaps appear side by side. New dated tasks can repeat daily, on weekdays or weekly for up to 90 calendar days including the first date. Occurrences are independent. Use Stop future repeats on an occurrence to remove later unfinished dates.

### Optional Google sync

1. Use HTTPS or `npm start`. If switching origins, export a JSON copy first. See the [Firebase checklist and scoped rules](docs/START.md).
2. Open Cloud and choose Sign in with Google. Use a unique passphrase of 12 or more characters. Confirm it on first use and store it safely. A lost passphrase cannot be recovered. Check cloud copy and choose Enable sync to upload the first workspace.
3. On another device use the same account and passphrase, then select Use cloud copy. Local and cloud snapshots replace one another without merging. Export both copies before resolving a conflict if both contain work you need.
4. Changes upload after one second of inactivity. Wait for Synced before closing. Incoming edits pause uploads. Select Refresh cloud and compare copies before choosing one. This syncs the workspace including completed sessions, leaving active countdowns and settings local. Sign-in and the key last only for the open tab. Disconnecting does not erase local data.

**Host setup.** The bundled client uses Habit Tracker’s public Firebase configuration. It only accesses `users/{uid}/habitData/pomidoro-v1`. Verify Google sign-in and owner-only access before uploading personal data. Preserve the rules for existing applications. The complete rules file here is for the emulator only.

Workspace JSON is encrypted with AES-GCM and a passphrase-derived key before upload. The current implementation uses one document capped at 950,000 base64 payload characters. The tests cover encryption, scheduling and revision checks. Real Google OAuth and production access rules require a hosted account test.

### Moving a workspace

Open Cloud → Export JSON in this version before switching copies. Choose Import JSON in the destination and check the totals before replacing data. Import replaces the workspace, so export the destination first if you want to keep it. Backups include tasks, goals, habits, session history and layout. Timer preferences and active countdowns stay on the original device. A copy downloaded before this feature cannot export a backup. To retain its data, first open the updated app at the same original path in the same browser if supported.

- A browser profile stores its own data. Use one tab at a time. A downloaded copy cannot access the storage of the hosted site. Use JSON to move a local workspace into a hosted version. Importing Hendle records is not supported.


---

## Features

**Timer**
- Three modes: **Focus** (25 min), **Short break** (5 min) and **Long break** (15 min)
- A long break comes after every 4 focus sessions, with a cycle counter on screen
- Click the clock to set any duration; your custom times are remembered
- The remaining time shows in the browser tab title, so you can see it from other tabs
- Keeps the correct time if the tab sleeps or you reload the page
- Switching modes while a timer runs keeps it going in the background, with a "Back to focus" link
- Starting another mode parks the unfinished one: its time is kept (badge on its tab) until you resume or reset it
- Optional auto-start: focus → break → focus without pressing Start
- "Completed" counts only fully finished focus sessions; it survives a reload but starts from zero on a new visit
- The time can't be edited while a timer is started
- While the timer runs, the mode tabs, task button, keyboard hints, Theme and Settings buttons fade away until you pause, and the clock slides into the Settings button's place (can be turned off in Settings → Timer)

**Tasks**
- Add tasks one per line, check them off, edit them, and drag to reorder
- The current task is shown next to the timer
- Hide the list when you want a clean screen

**Sound**
- Eleven gentle end-of-session sounds: Wind chimes, Warm glow, Droplets, New Year bells, Snowflakes, Music box, Harp, Soft marimba, Singing bowl, Birdsong and Soft digital
- Focus sounds that play while you focus: White, Pink and Brown noise, Rain, Ocean and Fireplace, with their own volume
- Volume control and a mute switch
- All sounds are generated live with the Web Audio API — no audio files

**Themes**

| Theme | Look |
|---|---|
| **Classic** | Clean, warm and calm. The colors shift with each mode. |
| **Black** | Classic in black and white with heavy type. The button color is yours to pick. |
| **Hacker** | A terminal console with phosphor glow. |
| **Rose Scrapbook** | A pink collage of paper notes, tape, a bow, blossoms and lilies. |
| **Blossom Doodle** | Cherry blossoms and lilies with white doodles. |

Every theme has its own accent color: pick a preset (Tomato, Orange, Yellow, Green, Cyan, Blue, Violet, Pink, White, and more) or any custom color. **Time thickness** (Thin → Heavy) can be set per theme too.

**Settings** (gear icon)

- **Timer:** focus / break lengths, long break after N sessions, auto-start, keep the timer running when switching modes
- **Sounds:** end-of-session sound and volume
- **Focus sounds:** background noise while you focus
- **Clock & date:** show the current time and date in the top bar, 24-hour time, seconds, date format

## Keyboard shortcuts

| Key | Action |
|---|---|
| `Space` | Start / pause |
| `R` | Reset the timer |
| `1` / `2` / `3` | Focus / Short break / Long break |
| `T` | Edit tasks |

## Development and verification

Use Node.js 22 or 24 and Java 21 for the Firebase emulators.

```bash
npm ci
npm run build
npm test
npx playwright install chromium
npm run test:e2e
npm run test:db
```

The build refreshes `assets/app.js` and the lazy Google client in `assets/sync.js`. It creates a static copy under `dist/`. The browser tests run against that code served from the repository root. Run them after rebuilding. Set `CHROMIUM_PATH` only when using a custom Chromium binary.

The database suite uses the demo project with local Auth and Firestore services. The browser test uses a test-only Google credential in two independent profiles. Production Google OAuth, the user’s device and deployed permissions require separate verification. The test build is intercepted in the browser and never copied into the production assets.

Deploy only the contents of `dist/` when publishing a static build. Keep the existing origin for access to previously saved local data.

## Privacy

Default storage is local to this browser. Timer state, tasks and all settings are saved in `localStorage` (under keys starting with `pomodoro-classic:`). The "Completed" counter is kept in `sessionStorage`, so it lasts only for the open tab. Cloud is opt-in. Loading Google sign-in contacts Firebase. Enabling sync sends an encrypted workspace and account metadata to Firestore. Local data and JSON exports are unencrypted.

## Code map

- `src/Focus.jsx`, `src/engine.js` and `src/DayPanel.jsx` handle the timer, task list and session receipts.
- `src/Workspace.jsx`, `src/Planning.jsx`, `src/Timeline.jsx` and `src/Goals.jsx` contain the connected views.
- `src/model.js` and `src/schedule.js` calculate attribution, schedules, milestones and progress.
- `src/backup.js`, `src/Cloud.jsx`, `src/cloud.js` and `src/firebase-client.js` manage import, encryption and sync.
- `assets/classic.css` extends the original timer and workspace styles.
