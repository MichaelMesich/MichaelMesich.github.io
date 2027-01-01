# Easy Chouette – Version history

Versioning: MAJOR.MINOR.PATCH
- MAJOR: big changes, or saved files from older versions may not load the same way.
- MINOR: new features.
- PATCH: fixes and small wording or layout tweaks.

History is grouped by MAJOR.MINOR; patch fixes are folded into their release's notes.
Every release: update APP_VERSION and the CHANGELOG list in index.html (newest at the top),
add the same entry here, and save a copy of the release in the releases folder.

## 1.8 — 2027-01-01
- ⤢ Full sheet button hides the menu so the scoresheet fills the screen, with a slim bar for ➕ Row and ⤡ Menu. Remembered on this device.
- Narrower check column: ✅ when a row balances, ⚠ and the amount when it's off; the Totals label is gone.
- Player totals stand out: bold, larger numbers on a deep navy band, with negatives in orange.
- How it works links to a YouTube chouette tutorial.
- Fix: buttons and pop-ups work even where browser storage is blocked (file previews, some private modes); pop-ups close when you click outside them.
- The rotation note links to free 3D-printable Chouette tiles on MakerWorld.

## 1.7 — 2027-01-01
- QR code in the Share dialog: scan it with a phone camera to join the session.
- Text and score boxes scale with the screen: bigger on large monitors, still compact on phones.
- Player columns share the screen width so all players fit without sideways scrolling.

## 1.6 – 2026-12-09
- Light / dark mode button in the header; choice remembered on this device, otherwise follows the device setting.
- Softer light mode: warm off-white and sage-gray instead of stark white.

## 1.5 – 2026-12-04
- Start screen for the plain site address: start a new session, continue the last one, or open a recent session.
- "How it works" guide: opens on a first visit and is always available from the ❓ button in the header.
- Icons on the action buttons: ➕ Row, 👤 Add Player, 📝 New session, 🕘 History, 💾 Save file, 📂 Load file.
- Clear scores button removed so recorded scores cannot be wiped by accident; use 📝 New session to start fresh.
- Gray check column (clearly not editable) and a slate-gray Totals row with a double underline.
- Version history grouped by release (1.5, 1.4, …) instead of every small fix.
- How it works notes that player rotation is tracked at the table (tiles, Jenga blocks or paper), not on the scoresheet.
- Fix: a player brought back with ↩ rejoins the active players instead of landing among the OUT players.
- Footer link back to Michael's Little Web Projects (https://michaelmesich.github.io/).

## 1.4 – 2026-12-04
- "$" checkbox column: tick it to mark an accounting (money settling) row; the row is lightly shaded.
- Positive scores and totals show a + sign.
- Colour-blind-friendly colours: balanced rows blue with ✅, unbalanced rows orange with ⚠ and the amount off, negatives bold.
- Pop-ups close when you tap outside them, with a ✕ button that stays visible while scrolling.
- Brand-new sessions start with Player1 and Player2.

## 1.3 – 2026-12-04
- Renamed to Easy Chouette, with a new owl icon (chouette is French for owl).

## 1.2 – 2026-12-04
- Players with scores can only leave once their balance is 0; they are then marked OUT, grayed out, locked and moved to the far right (↩ brings them back).
- Players with no scores can still be removed completely. New sessions start with only the active players.

## 1.1 – 2026-12-04
- Friendly session names like “Dec 4, 2026 Session 1”, editable and shared with everyone on the link.
- Session History with Open, Share and Remove; Share button to send the link by phone share, copy, text or email.
- Status line explains why an online save failed.

## 1.0 – 2026-12-04
- First release, based on the NoInterlockTest sheet of the Chouette workbook.
- Score grid for up to 16 players and 98 rows, with player totals and a balance check on every row.
- Automatic saving on this device plus online saving and live sharing (Firebase); each session has its own link, no sign-in needed.
- Save file / Load file backups.
