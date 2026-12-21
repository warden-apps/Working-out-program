# Ascent

The standalone HTML runs locally. The web version can be served from this directory.

An eight-week calisthenics web app for home and park training. Open **Workout** and press **Start Day 1** whenever you are ready. **Pick a date** is optional. Until you start, you can preview the entire plan without committing to dates.

- Work through warm-up, skill practice, strength sets and cool-down one step at a time. Rest is shown as text.
- In **Guide → Exercise benefits**, select a group or search by movement, muscle or skill. Each entry explains its purpose. **For later** lists skills outside this block.
- **Plan** shows the eight-week handstand push-up targets. Work from pikes to wall presses, then practise balancing through a small bend and press near the wall. Choose your controlled level when you start. Targets never change your saved volume stage.
- On the first home day in weeks 7–8, a shallow freestanding attempt is an option if you meet the checks and have a reliable exit. Record 1 for a balanced return, 0 for a miss or **Skip** if you did not try.
- The first park day starts with paused front lever raises. The second home day keeps planche leans and pikes, then adds pseudo planche push-ups. On the second park day, hold a front lever before practising front lever pull-ups. You can see each exercise on **Plan** and start with the suggested variation. Regular main work is planned around 40% push, 40% pull and 20% lower body. A free attempt takes one press slot and provides less muscle work than a full set. Core and other practice are separate.
- The leaning push-ups and lever pull-ups each replace one regular horizontal set at A and B and two at C. Ordinary push-ups and rows remain. Choose an easier variation if your position breaks down. Optional brisk walks fit on days 3 and 5. Day 7 stays free.
- Use the selected exercise or choose its fallback. A different drill changes the unit, sets, effort cue and rest where needed. The two park days remember separate choices. Check **Clean sets** only when you had the indicated margin. After two matches, the app can suggest a progression. Stage changes stay manual.
- For a heavy but pain-free warm-up, **Train lighter** omits skills and reduces working sets to a minimum of one per exercise. The next normal day keeps its own targets. Stop for joint pain.
- Set each counter to the number you actually completed. **Save sets** confirms the values. Use **Skip** when you need to leave something out.
- On a saved workout, open **Workout feedback** to preview the results and copy a template. Fill in the blanks after pasting. It excludes notes and sends nothing automatically.
- **Progress → Compare sets** appears when consecutive weeks contain matching exercises on the same training day. Check that resistance, depth and effort were comparable. The app highlights a sequence of two drops without assuming a cause.
- If life interrupts a session, reopen it with **Resume workout**. If a day slips, **Do this today** shifts upcoming dates and keeps recovery days.
- Use **Plan** to preview workouts, **Progress** for weekly check-ins and **Guide** for progression and recovery. Start at stage A. Move up only when ready.
- On a phone, open the link online first, add it to your home screen and use that icon for logging. The app works offline after the first successful install.

## Your log

Records live in this browser's local storage. The app has no account system, analytics or server for workout data. Browsers, installed apps and devices can have separate storage. Export a backup in **Settings** before switching devices or clearing data. Keep that file private. **Restore backup** replaces the local log after confirmation.

## Development

Serve this directory with a local HTTP server. No package installation or build is needed. Run `node --test program.test.cjs` to check the scheduling and training rules. Bump the cache name in `sw.js` after changing the app. The service worker only clears Ascent caches. The older Straight-Arm Block uses a separate log at the repository root.

Icons are from [Lucide](https://lucide.dev/) under the [included licence](LICENSE-lucide.txt). The training guide links to further reading.
