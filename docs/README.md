# Kharcha — Expense Tracker (PWA)

A personal expense tracker that works on phones, tablets and laptops, and can be installed like an app.
It uses Google or email login and syncs across devices, and it keeps working offline.
It's built on Firebase's free **Spark** plan, so no billing card is needed.

These steps assume the project is unzipped to **`D:\Projects\kharcha\`**. If you use a different folder, change the paths below.

---

## 1. Files

| File | What it does |
|---|---|
| `D:\Projects\kharcha\firebase.json` | Hosting + Firestore settings |
| `D:\Projects\kharcha\.firebaserc` | Your Firebase project id (edit this) |
| `D:\Projects\kharcha\firestore.rules` | Security: each user sees only their own data |
| `D:\Projects\kharcha\firestore.indexes.json` | Empty (no custom indexes needed) |
| `D:\Projects\kharcha\public\index.html` | App shell (login screen, nav, add-expense sheet) |
| `D:\Projects\kharcha\public\css\app.css` | All styling (light/dark, phone/tablet/desktop) |
| `D:\Projects\kharcha\public\js\config.js` | **Paste your Firebase config here** |
| `D:\Projects\kharcha\public\js\store.js` | Login + database layer (Firebase, or demo mode) |
| `D:\Projects\kharcha\public\js\data.js` | Categories, icons, money/date helpers |
| `D:\Projects\kharcha\public\js\app.js` | All screens: Home, History, Insights, Settings |
| `D:\Projects\kharcha\public\sw.js` | Offline support (bump `VERSION` on each deploy) |
| `D:\Projects\kharcha\public\manifest.webmanifest` | Install-as-app settings |
| `D:\Projects\kharcha\public\icons\*` | App icons |

Categories are defined in `public\js\data.js` (array `CATS`). If you add one there, add its key to the list in `firestore.rules` too.

---

## 2. Try it locally first (demo mode, no Firebase needed)

While `config.js` still says `YOUR_API_KEY`, the app runs in **demo mode** with sample data saved only in your browser.

```cmd
cd /d D:\Projects\kharcha\public
npx serve -l 5000
```
Open http://localhost:5000, sign in with any email and a password of at least 6 characters, and look around.

---

## 3. Create the free Firebase project

1. Go to https://console.firebase.google.com, click **Add project**, and name it (for example `kharcha-rahul`). Google Analytics isn't needed.
2. **Build → Authentication → Get started → Sign-in method**:
   - Turn on **Email/Password**.
   - Turn on **Google**, choose a support email, and save.
3. **Build → Firestore Database → Create database**. Pick location **asia-south1 (Mumbai)** and start in **production mode**.
4. **Project settings (gear icon) → General → Your apps → Web (`</>`)**. Register the app (you don't need to tick Hosting here), then copy the `firebaseConfig` values.
5. Paste those values into `D:\Projects\kharcha\public\js\config.js`.
6. Put your project id into `D:\Projects\kharcha\.firebaserc` in place of `YOUR_PROJECT_ID`.

---

## 4. Deploy (Windows Command Prompt)

Install Node.js LTS from https://nodejs.org first, then:

```cmd
npm install -g firebase-tools
firebase login
cd /d D:\Projects\kharcha
firebase deploy --only firestore:rules,hosting
```

When it finishes, the app is live at `https://YOUR_PROJECT_ID.web.app`. Send that link to your friend.

**To update later:** edit the files, change `VERSION` in `public\sw.js` (for example to `kharcha-v1.0.1`), and run:
```cmd
cd /d D:\Projects\kharcha
firebase deploy --only hosting
```

**Custom domain (optional):** go to Firebase console → Hosting → **Add custom domain**. Then add that domain under **Authentication → Settings → Authorized domains** so Google login works there.

---

## 5. Install on the phone

- **Android (Chrome):** open the link, then menu ⋮ → **Install app / Add to Home screen** (or use Settings → Install inside the app).
- **iPhone (Safari):** open the link, then Share → **Add to Home Screen**.

---

## 6. How the data is stored

```
users/{uid}/expenses/{id}  →  { amt, cat, sub, date "YYYY-MM-DD", pay, note, ts, updatedAt }
users/{uid}/meta/settings   →  { budget, catBudgets: { food: 9000, ... } }
```
The rules in `firestore.rules` only let a signed-in person read and write their own `users/{uid}` data.

**Optional: make it private to your friend.** Anyone with the link can create their own empty account. To block that, open Firebase console → Authentication → **Settings → User actions** and untick **Enable create (sign-up)** after your friend has made his account.

## 7. Features

- Login with Google or email/password, plus a forgot-password email
- Quick add in a bottom sheet with 9 categories and their sub-types, Today/Yesterday shortcuts, UPI/Cash/Card, and an optional note
- Quick sums in the amount box (`120+80`), and the app remembers the last category used
- Home: month total, comparison with the same point last month, a budget ring with how much you can spend per day, a donut chart and category bars (with per-category budget limits), and recent expenses
- History: search, category filter chips, entries grouped by day with day totals, tap to edit, and delete with Undo
- Insights: 6-month trend with average and budget lines, a daily spend calendar (tap a day), top spends by type, and how you paid
- Settings: budgets, light/dark/system theme, CSV export (this month or everything), install button, sign out
- Swipe left/right (or use the ← → keys) to change month; press `N` on a laptop to add an expense
- Works offline: entries save instantly and sync when the connection returns
