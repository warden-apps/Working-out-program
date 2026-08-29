# Straight-Arm Block

A 9-week planche and front lever training block as an installable web app — pick your start
date, and the whole program maps onto real dates with a calendar, per-exercise ticking, rest
timers and bodyweight tracking.

Built from the training block in `Straight-Arm-Block.pdf`. The programming reasoning and
sources live in the PDF; this app is the day-to-day tool.

## Putting it on GitHub Pages

1. Create a repository and push everything in this folder to it.
2. **Settings → Pages → Source: Deploy from a branch**, pick `main` and `/ (root)`.
3. Wait a minute, then open `https://<your-username>.github.io/<repo-name>/`.

That is all it needs — no build step, no dependencies, no framework.

### Add to Home Screen

- **iOS:** open in Safari → Share → Add to Home Screen. It launches full-screen with the icon,
  no browser chrome. `apple-touch-icon.png` must stay at the repository root, which is where
  iOS looks for it regardless of what the HTML says.
- **Android:** Chrome offers "Install app" from the ⋮ menu.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The entire app — markup, styles and logic in one file |
| `manifest.webmanifest` | Name, colours and icons for installing to the home screen |
| `sw.js` | Service worker, caches the app so it opens offline at the park |
| `apple-touch-icon.png` | 180×180, iOS home screen. Must stay at the root |
| `icon-192.png`, `icon-512.png` | Android / PWA icons |
| `icon-src.html` | The SVG the icons were rendered from, if you want to change them |
| `serve.pl` | Local test server, not needed for deployment |

## Running it locally

The app needs a real HTTP origin — `localStorage` and service workers do not work properly
when you open the file directly with `file://`.

```bash
perl serve.pl 8099 .
```

Then open `http://127.0.0.1:8099/`.

## How the schedule works

You pick a start date and the app lays 63 days over it:

| Cycle day | Session | Load |
| --- | --- | --- |
| 1 | Skill A — Maximal | Straight-arm |
| 2 | Legs & Core | Elbow-free |
| 3 | Skill B — Volume | Straight-arm |
| 4 | Rest | — |
| 5 | Skill C — Dynamic | Straight-arm |
| 6 | Legs 2 & Compression | Elbow-free |
| 7 | Rest | — |

The three straight-arm days stay 48 hours apart whatever weekday you start on, which is the
point of the whole structure — tendon collagen balance runs net-negative for the first 36 hours
after loading and net-positive from 36 to 72. "Snap to the following Monday" is on by default
so the cycle lines up with calendar weeks, but unchecking it is perfectly safe.

Weeks 1–2 calibrate, 3–5 accumulate, 6–8 intensify, 9 is a deload. On the deload week the app
halves the set counts automatically and leaves the difficulty alone.

## Your data

Everything is stored in `localStorage` in the browser you use it in. Nothing is uploaded and
there is no account.

That also means clearing site data, switching phone, or using a different browser loses it.
**Log → Export backup** writes a JSON file; **Import backup** restores it. Do that before you
change anything about the device.

## Changing the program

The five sessions live in the `SESSIONS` array near the top of the `<script>` block in
`index.html`. Each exercise is an object:

```js
{ tag:"B1", n:"Band-assisted straddle planche", d:"4 × 6–10s", r:"1:30", sup:1,
  note:"Band at the hips, at your centre of gravity..." }
```

`d` is the dose, `r` is the rest, `sup:1` marks a superset pair (matching letters pair up).
The deload halving only rewrites doses shaped `N × ...`, so `"13 min"` and `"4 exercises"`
are left alone deliberately.

If you edit `index.html`, bump `CACHE` in `sw.js` — otherwise the service worker keeps serving
the old copy to anyone who already installed it.

---

General training guidance, not medical advice. Persistent joint pain needs a clinician, not a
program.
