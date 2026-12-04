# Chouette Score Tracker (version 1.2.1)

A single-page scorecard (from the NoInterlockTest sheet) for GitHub Pages.

- Every change saves automatically in the browser, so a refresh or crash loses nothing.
- Optional: Firebase Firestore saves each session online and syncs it live between phones.
- Each session gets a random ID in the link (`?s=...`). Anyone with the link can view and edit; no logins.

## 1. Put it on GitHub Pages
1. Add `index.html` to your repository (root or `/docs`).
2. Settings → Pages → deploy from your branch.
3. Open `https://<you>.github.io/<repo>/`. It works right away in "this device only" mode.

## 2. Set up Firebase (free Spark plan, no credit card)
1. Go to https://console.firebase.google.com and sign in with a Google account.
2. **Add project** → name it (e.g. `chouette`) → Google Analytics can be turned off → Create.
3. **Build → Firestore Database → Create database** → pick a location near you (e.g. `nam5`/us-central) → start in **production mode**.
4. In Firestore, open the **Rules** tab, replace everything with the contents of `firestore.rules`, and click **Publish**.
5. Project Overview → click the **web icon `</>`** → register an app (any nickname, skip Hosting).
   Firebase shows a `firebaseConfig = { ... }` block.
6. (Done in 1.0.1 – project "easy-chouette" is already set in the file.) Paste those six values into the `firebaseConfig` section near the top of the script in `index.html`, commit, and push.
7. Optional but recommended: Google Cloud console → APIs & Services → Credentials → your "Browser key" →
   **Website restrictions** → add `https://<you>.github.io/*`.

The Firebase web settings are meant to be public; the rules file is what protects the data.

## Using sessions
- **New session** creates a fresh ID (keeps the player names).
- Each session gets a name like "Dec 4, 2026 Session 1"; tap the name to change it.
- **📤 Share** sends the session link by your phone's share menu, text, email, or copy.
- **History** lists sessions opened on this phone, with Open / Share / Remove.
- **Save file / Load file** keeps a backup copy you control.

Notes: if two people edit at the same moment, the most recent save wins. Free-plan limits
(50,000 reads and 20,000 writes per day) are far beyond a golf group's use.

## Publishing a new version
1. Replace `index.html` in your repository with the new version and push.
2. The version number shows at the bottom of the page ("Version x.y.z · What's new").
3. See `CHANGELOG.md` for the full version history.
