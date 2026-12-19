# Aqua

Water delivery / service app — an Expo (React Native) customer app plus a Next.js admin web dashboard, backed by Firebase (Auth + Firestore) and Expo push notifications.

## Repository layout

```
app/    Expo React Native app (customer-facing)
web/    Next.js admin dashboard + API routes
seed/   Firebase Admin SDK seeding scripts
```

## Setup

### 1. Firebase

1. Firebase console: create a project, enable **Email/Password** auth and **Firestore**.
2. Paste the web config into `app/firebase.js` and `web/app/page.js`.
3. Publish `firestore.rules`.

### 2. Seed data

1. Firebase console → Project settings → Service accounts → generate a key.
2. Put `serviceAccount.json` in `seed/` (never commit it — it is gitignored).
3. Run:

```bash
cd seed
npm init -y
npm i firebase-admin
node seed.js
```

### 3. Mobile app

```bash
cd app
npx expo install firebase @react-native-async-storage/async-storage
npx expo start          # or: npx expo start --tunnel
```

For EAS builds/credentials: `eas.json` is configured; Android package is set in `app.json`, and `google-services.json` is included for FCM push notifications.

### 4. Admin web

```bash
cd web
npm i firebase
npm run dev
```

### 5. Admin user

1. Add a user in Firebase Auth.
2. In Firestore, set `users/<uid>` with `role: "admin"` and `approved: true`.

## Deployment

- **Web**: deployed on Vercel (`npx vercel --prod` from `web/`).
- **Mobile**: Expo / EAS (`eas build`, `eas submit`).
