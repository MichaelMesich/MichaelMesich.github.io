# Easy Chouette – Version history

Versioning: MAJOR.MINOR.PATCH
- MAJOR: big changes, or saved files from older versions may not load the same way.
- MINOR: new features.
- PATCH: fixes and small wording or layout tweaks.

Every release: update APP_VERSION and the CHANGELOG list in index.html (newest at the top),
add the same entry here, and save a copy of the release in the releases folder.

## 1.5.3 – 2026-12-04
- Add-player button renamed to "👤 Add Player".

## 1.5.2 – 2026-12-04
- Add-player button renamed to "👤 New player".

## 1.5.1 – 2026-12-04
- Icons on the action buttons (➕ Row, 👤 Player, 📝 New session, 🕘 History, 💾 Save file, 📂 Load file).
- Removed Clear scores to protect recorded scores; use New session instead.

## 1.5.0 – 2026-12-04
- Start screen for the plain site address: new session, continue last, recent sessions.
- "How it works" guide: shown on first visit, always available from the ❓ header button.

## 1.4.3 – 2026-12-04
- Brand-new sessions start with Player1 and Player2.

## 1.4.2 – 2026-12-04
- Positive scores show a + sign once you leave the box; typing + also works.

## 1.4.1 – 2026-12-04
- Pop-ups close when you click outside them; sticky ✕ close button in each pop-up.

## 1.4.0 – 2026-12-04
- New "$" checkbox column: tick to mark an accounting row (lightly shaded).
- Positive totals show a + sign.
- Colour-blind-friendly colours: balanced = blue ✅, unbalanced = orange ⚠ Off by, negatives bold.

## 1.3.0 – 2026-12-04
- Renamed to Easy Chouette.
- New owl icon for the browser tab and page header.

## 1.2.1 – 2026-12-04
- Fix: New session always opens a fresh session with only active players, including when the page is opened as a local file.

## 1.2.0 – 2026-12-04
- Players with scores can only leave when their balance is 0.
- Leaving marks the player OUT: column grayed out, locked and moved to the far right; past scores kept; ↩ brings them back.
- Players with no scores can still be removed. New players go before OUT players. New sessions carry over active players only.

## 1.1.1 – 2026-12-04
- Fix: online saving works even before the updated database rules are published (name stays on the device until then).
- Status line now explains why a save failed.

## 1.1.0 – 2026-12-04
- Friendly session names like "Dec 4, 2026 Session 1" (numbered per day); tap to rename; name syncs online.
- Session history (was Recent) with Open, Share and Remove for each session on this device.
- Share button beside the session name: phone share sheet, copy link, text or email.
- Requires republishing firestore.rules (adds the session name field).

## 1.0.1 – 2026-12-04
- Online saving switched on: connected to the Easy Chouette Firebase database.

## 1.0.0 – 2026-12-04
- First release, based on the NoInterlockTest sheet of the Chouette workbook.
- Score grid for up to 16 players and 98 rows, with player totals at the top.
- Row check: green when a row adds up to 0, red with the amount it is off by when it does not.
- Automatic saving on the device, so a refresh or browser crash loses nothing.
- Optional Firebase online saving and live sharing; each session has its own random ID in the link, no sign-in.
- New session, Share link, Recent sessions, Save file / Load file backups.
