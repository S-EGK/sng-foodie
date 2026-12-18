# SNG Foodie · Joplin

[Open SNG Foodie](https://s-egk.github.io/sng-foodie/)

GitHub Pages saves changes per browser. Copy checklist link shares a snapshot of visited dates and added locations. Open it to merge entries. Anyone with the link can read them. No automatic sync or removal propagation. Change diner to rate or vote separately on one device.

A group dinner tracker with a directory of 231 candidate locations. Each branch has a unique number. Check seating and menu details before visiting. The directory is a December 2026 snapshot, not a live restaurant feed.

## Preview on Ubuntu

Run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` from this folder and open http://localhost:8000. Local visits stay in this browser and do not migrate to the shared list. Run `node test.cjs` for the offline logic checks.

## Optional separate Firebase hosting for automatic sync

1. Create a new Firebase project at https://console.firebase.google.com/ and register a Web app. Skip Analytics if you don't need it. Use the default Hosting site. No credentials belong in this repository.
2. In Authentication → Sign-in method, enable Google and select the support email. Check that the project's web.app domain is authorized in Authentication settings.
3. Create the default Cloud Firestore database in production mode. Use a dedicated project because deployment replaces its Firestore rules.
4. In Firestore → Data, create collection `members`. Give each person, including yourself, a document whose ID is their exact Google account email. Add a boolean field `approved` set to true. Delete their document to revoke access. Never commit the email list.
5. Install the Firebase CLI on a supported Node.js release and deploy from the project folder. Replace YOUR_PROJECT_ID with the ID shown in project settings.

```sh
npm install -g firebase-tools
firebase login
firebase deploy --project YOUR_PROJECT_ID --only firestore:rules,hosting
```

6. Open the Hosting URL printed by the CLI. The app reads the Firebase public web configuration from the Hosting reserved URL. Sign in from a regular browser. Pin this URL in Discord once tested. The default site has no dependency on GitHub Pages or another website.
7. Test with two approved accounts. Mark a place visited and confirm it leaves the other account's draw. Rate it 0 and 5 to check for a 2.5 average. Confirm that an unapproved account cannot open the group. Undo the test visit and clear the test scores.

## Group behavior

- Every member can add restaurants, update the shared visit date and replace the current poll. Starting a poll draws up to three unvisited locations. Each member gets one changeable vote. A visit removes that place from the poll.
- Search, cuisine and fast-food filters narrow the draw. Visit and rating filters affect the displayed list only. New entries start at suffix 1000 to avoid collisions with the original directory. If two people add to the same category simultaneously, reload and retry a rejected addition.
- Reviews, votes and favorites are stored per account and readable by approved members. Google display names appear on written reviews. The site assets and seed directory are public on Firebase Hosting. Group records are restricted by Firestore rules. Membership is managed in the console only.
- No prior HTML or PDF progress is imported. The browser preview does not simulate authentication or Firestore security.

[Firebase Hosting configuration](https://firebase.google.com/docs/hosting/reserved-urls) · [Google sign-in](https://firebase.google.com/docs/auth/web/google-signin) · [Firebase CLI](https://firebase.google.com/docs/cli)
