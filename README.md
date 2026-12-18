# Phase 1 setup
1. Firebase console: new project, enable Email/Password auth and Firestore. Paste web config into mobile/firebase.js and admin/app/page.js. Publish firestore.rules.
2. Seed: put serviceAccount.json (Project settings > Service accounts) in seed/. Never commit it.
   cd seed && npm init -y && npm i firebase-admin && node seed.js
3. App: npx create-expo-app app --template blank
   cd app && npx expo install firebase @react-native-async-storage/async-storage
   copy mobile/*.js into app/, then npx expo start
4. Admin: npx create-next-app web (JavaScript, App Router). cd web && npm i firebase
   copy admin/app/page.js over web/app/page.js, npm run dev
5. Admin user: add a user in Auth, then Firestore users/<that uid>: role "admin", approved true.
