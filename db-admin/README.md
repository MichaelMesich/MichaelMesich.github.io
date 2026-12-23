# Database Manager (version 1.0.0)

One page to view and clean out the online sessions for **Easy Chouette** and **Determined Swiss**.
Only your Google account can list or delete anything; the public sites keep working exactly as before.

## One-time setup (about 10 minutes)

Do steps 1–3 in **both** Firebase projects (easy-chouette and determined-swiss) at https://console.firebase.google.com

1. **Turn on Google sign-in**: Build > Authentication > Get started (if asked) > Sign-in method > Add new provider > Google > Enable > pick your support email > Save.
2. **Allow your site address**: Authentication > Settings > Authorized domains > Add domain > `michaelmesich.github.io` (determined-swiss probably has it already).
3. **Publish the new rules**: open the matching rules file from this folder
   (`chouette-firestore.rules` or `determined-swiss-firestore.rules`), replace
   `YOUR-GOOGLE-EMAIL@gmail.com` with the Google account you sign in to Firebase with,
   then paste it all into Firestore Database > Rules > Publish.

4. **Put the page online**: create a new GitHub repository named `db-admin`, upload `index.html`,
   and turn on Pages (Settings > Pages > Deploy from branch > main). The page will be at
   https://michaelmesich.github.io/db-admin/

## Using it
- Click **Sign in with Google** on each database card (each project signs in separately).
- Sort by any column. Use **Select old**, **Select never used**, or both, then **Delete selected**.
- A backup file of what you delete is downloaded first (untick the box to skip it).
- Deleting a Determined Swiss tournament also removes its hidden director key and director-device records.

## Safety notes
- The page itself holds no secrets; the rules file is what protects the data.
- The page is marked "noindex" so search engines won't list it.
- Copies saved on a player's own device (browser storage) are not affected by deleting online entries.
