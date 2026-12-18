import { initializeApp } from "firebase/app";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Import the functions you need from the SDKs you need
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
export const firebaseConfig = {
  apiKey: "AIzaSyDOICp3wE9EjsLE2PeZwLbb42qARVsQB8U",
  authDomain: "assessment-fa2e2.firebaseapp.com",
  projectId: "assessment-fa2e2",
  storageBucket: "assessment-fa2e2.firebasestorage.app",
  messagingSenderId: "280028175657",
  appId: "1:280028175657:web:95312169227cb40a9a6b38",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});
export const db = getFirestore(app);
