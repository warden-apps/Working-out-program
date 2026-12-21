# Ascent

[Open Ascent](https://warden-apps.github.io/Working-out-program/strength/)

An eight-week calisthenics web app for home and park training. Open **Workout** and press **Start Day 1** whenever you are ready. **Pick a date** is optional. Until you start, you can preview the entire plan without committing to dates.

- Work through warm-up, skill practice, strength sets and cool-down one step at a time. Rest is shown as text.
- Set each counter to the number you actually completed. **Save sets** confirms the values. Use **Skip** when you need to leave something out.
- If life interrupts a session, reopen it with **Resume workout**. If a day slips, **Do this today** shifts upcoming dates and keeps recovery days.
- Use **Plan** to preview workouts, **Progress** for weekly check-ins and **Guide** for progression and recovery. Start at stage A. Move up only when ready.
- On a phone, open the link online first, add it to your home screen and use that icon for logging. The app works offline after the first successful install.

## Your log

Records live in this browser's local storage. The app has no account system, analytics or server for workout data. Browsers, installed apps and devices can have separate storage. Export a backup in **Settings** before switching devices or clearing data. Keep that file private. **Restore backup** replaces the local log after confirmation.

## Development

Serve this directory with a local HTTP server. No package installation or build is needed. Run `node --test program.test.cjs` to check the scheduling and training rules. Bump the cache name in `sw.js` after changing the app. The service worker only clears Ascent caches. The older Straight-Arm Block uses a separate log at the repository root.

Icons are from [Lucide](https://lucide.dev/) under the [included licence](LICENSE-lucide.txt). The training guide links to further reading.
