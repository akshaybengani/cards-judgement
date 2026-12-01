<div align="center">

<img src="web/icons/icon-512.png" width="104" alt="Judgement" />

# Judgement

**A score keeper for the Indian card game Judgement, also called Kachufool.**

Calls, the rotating rang, a round timer, a live leaderboard and a scoreboard
picture you can drop straight into the family WhatsApp group.

[**cards-judgement.akshaybengani.com**](https://cards-judgement.akshaybengani.com)

[![Platform](https://img.shields.io/badge/platform-any%20browser-2B2340)](#)
[![Offline](https://img.shields.io/badge/network-none%20after%20load-2B2340)](#offline-and-private)
[![Docker](https://img.shields.io/badge/docker-nginx%20unprivileged-2B2340)](docs/DEPLOY.md)
[![License](https://img.shields.io/badge/license-PolyForm%20Noncommercial-2B2340)](LICENSE)

</div>

---

<p align="center">
  <img src="docs/screens/leaderboard.jpg" width="260" alt="Leaderboard with crown, medals and streaks" />
  &nbsp;
  <img src="docs/screens/bidding.jpg" width="260" alt="Bidding: the rang card, dealer, timer and a call stepper per player" />
  &nbsp;
  <img src="docs/screens/share-image.jpg" width="260" alt="The generated scoreboard image" />
</p>

## Why this exists

Every Judgement night ends the same way: someone's notebook full of crossed out
numbers, an argument about whether round nine was hearts or clubs, and nobody
quite sure who's winning until the very end.

This keeps the whole table's score on one phone. It knows which rang comes next,
how many cards to deal, who's dealing, and who's on a streak, and when you're
done it hands you a picture of the scoreboard instead of a notebook page.

## How a round works

1. **Deal.** The app shows how many cards each player gets and the rang (trump)
   for the round, as a big card with its Hindi and English name. The dealer
   moves one seat each round and the stopwatch starts on its own.
2. **Call.** Everyone calls at the same time how many tricks they'll win, so
   nobody hears anyone else's number first. Tap each player's `+` / `−` to enter
   the calls. A bar shows whether the table is over or under the tricks in play.
3. **Result.** After the hand, mark each player **Made** or **Failed**.
4. **Save.** Scores, ranks and streaks update and the next round is dealt.

### Scoring

```
made your exact call   →  10 + call     (call 0 = 10, call 3 = 13)
missed by any amount   →  0
```

The base of 10 is a house rule you can change. Scores are never stored: every
total is recomputed from the calls and results, so changing the base mid game
rescores every round consistently, and undoing a round can't leave a total
behind.

### The rang rotation

<table>
  <tr><td>1</td><td><b>काला पान</b> Kaala Paan</td><td>Spades ♠</td></tr>
  <tr><td>2</td><td><b>ईंट</b> Iit</td><td>Diamonds ♦</td></tr>
  <tr><td>3</td><td><b>लाल पान</b> Laal Paan</td><td>Hearts ♥</td></tr>
  <tr><td>4</td><td><b>चिड़ी</b> Chedi</td><td>Clubs ♣</td></tr>
</table>

You pick the starting suit. If the table agrees to change one round's rang,
**Change rang** overrides just that round and the rotation carries on after it.

### No round limit

Cards start at the maximum (`52 ÷ players`, so 13 each for four), drop by one a
round to the minimum, climb back up, and keep going:

```
13 → 12 → … → 1 → 2 → … → 13 → 12 → … → 1 → …
```

There's no fixed game length. Play five rounds or five hundred, then tap
**Finish game** whenever the table's done. You get a podium, and the game is
saved to History.

## Sharing the scoreboard

**Share scoreboard** draws the leaderboard and the round by round scorecard
into a single image on a `<canvas>`, entirely on the phone. In the same tap it:

- copies the image to the clipboard, so you can paste it straight into a chat;
- keeps a JPG ready for **Share image**, which opens the phone's share sheet.

Browsers only accept PNG on the clipboard, so the copy is a PNG of the same
picture; the shared and saved file is a JPG. Very long games show the latest 40
rounds in the picture, with a note, and the totals still count every round.

## Everything else

| | |
|---|---|
| **Players** | 2 to 7, with names, seating order and a signature toy colour each (Coral Red, Sunny Yellow, Sky Blue, Mint Green, Grape Purple, Tangerine Orange, Bubblegum Pink). Picking a colour someone else has swaps the two. |
| **Leaderboard** | Live ranking with a crown and medals, last round's points, and 🔥 streaks for two or more made calls in a row. |
| **Scorecard** | Every round's cards, rang, time taken, each player's call ✓/✗, points and running total. |
| **Timer** | Starts with each round, with pause and reset. Every round's duration is recorded. |
| **Undo** | Reopens the last round at the result step, even after the game is finished. |
| **History** | Past games, finished or not, with the winner and the time played. |
| **Export** | The scoreboard image, plus a CSV of every round. |

The look is deliberately a box of chunky wooden toys: thick outlines, big round
corners, and buttons that sit raised and press down with a little spring when
you tap them. Every suit, card, crown and medal is inline SVG, so there are no
images to break.

## Offline and private

- **No backend.** The whole app is one HTML file. Games live in the browser's
  `localStorage` on your phone; nothing is sent anywhere, and there's no
  account, analytics or ad script.
- **Refresh proof.** Every tap is saved, so a refresh or a closed tab never
  loses a game. The round timer is stored as timestamps, so it keeps counting
  through a reload.
- **Works offline.** A service worker caches the app on the first visit, so it
  opens with no connection. You can also just download `web/index.html` and
  open the file.
- **Installable.** Add it to your home screen and it opens full screen like an
  app.

## Security

It's a static page, but it's on the open internet, so it's been treated like
one. The short version:

- **A strict Content Security Policy** with no `unsafe-inline` for scripts. The
  inline script is hashed at image build time ([`tools/csp.mjs`](tools/csp.mjs)),
  so the browser runs exactly that code and nothing injected.
- **Saved data is untrusted.** Everything read back from `localStorage` is
  coerced to the exact type and range the app expects before it's shown, and
  player names are always escaped. A hand-crafted save full of `<script>` and
  `onerror=` payloads loads as plain text.
- **A locked-down container.** Non-root nginx, read-only filesystem, no Linux
  capabilities, `GET`/`HEAD` only, no open ports (it's reached through a
  Cloudflare Tunnel).

The full review, with every test that was run, is in
[`docs/SECURITY-REVIEW.md`](docs/SECURITY-REVIEW.md).

## Layout

```
web/
  index.html            the whole app: markup, styles and script in one file
  sw.js                 offline cache (network first for the page)
  manifest.webmanifest  install metadata
  icons/, og-image.png  rendered from tools/brand
  robots.txt, sitemap.xml, 404.html
docker/
  nginx.conf            static server, caching rules, method lock
  headers.conf          security headers included in every location
tools/
  csp.mjs               hashes the inline script into the CSP at build time
  render-assets.sh      renders icons and the social image with headless Chrome
  brand/                icon and social image sources
Dockerfile              node stage for the CSP, then nginx-unprivileged
docker-compose.yml      the app plus a Cloudflare Tunnel, hardened
.github/workflows/      builds to GHCR, then pings Portainer to redeploy
```

## Running it

No build step. Open the file:

```bash
open web/index.html
```

Or serve the folder, which is what turns on the offline service worker:

```bash
python3 -m http.server 8080 --directory web
```

The production image, locally:

```bash
docker build -t cards-judgement .
docker run --rm -p 8080:8080 --read-only --tmpfs /tmp --cap-drop ALL cards-judgement
```

## Tests

A Playwright suite plays a full game at six screen sizes, from a 320px Android
to an iPad mini, with three tables: four short names, seven 15 letter names,
and two players. On every screen and pop-up it fails on any sideways scroll,
anything poking off the edge, or text clipped inside a button.

```bash
npm install
npm test              # headless
npm run test:headed   # watch it play
SHOTS=1 npm test      # also save every screen to test-results/screens/
```

It found real bugs the first time it ran: grid columns growing to fit their
widest child (465px of content on a 360px phone), and name boxes that swapped
themselves out mid-typing, closing the phone keyboard between players.

### Regenerating the icons and social image

```bash
tools/render-assets.sh
```

## Deploying

Pushing to `main` builds the image in GitHub Actions, pushes it to
`ghcr.io/akshaybengani/cards-judgement` as `:latest` and `:sha-<commit>`, and
pings a Portainer webhook to redeploy. The server never builds anything, and
rolling back is changing one tag. Setup, the tunnel and the rollback steps are
in [`docs/DEPLOY.md`](docs/DEPLOY.md).

## Licence

[PolyForm Noncommercial 1.0.0](LICENSE): read it, run it, change it, share it
for any noncommercial purpose. Commercial use needs written permission.
