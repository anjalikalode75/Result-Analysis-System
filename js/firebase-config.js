// Firebase Configuration
// Replace the below config with your own Firebase project's config
// Get it from: Firebase Console -> Project Settings -> General -> Your apps

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";

// 🔧 REPLACE THIS WITH YOUR FIREBASE CONFIG
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCO2EVytGOfNfE6_vQral3uF4Q9FgRVhxo",
  authDomain: "result-analysis-6dc99.firebaseapp.com",
  projectId: "result-analysis-6dc99",
  storageBucket: "result-analysis-6dc99.firebasestorage.app",
  messagingSenderId: "330709617710",
  appId: "1:330709617710:web:dd0d5af53ac7fab6c163bf",
  measurementId: "G-B9R4EEYPV2"
};

// Initialize Firebase services
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// Persist login session in browser
setPersistence(auth, browserLocalPersistence).catch(console.error);

export { app, auth, db, storage };
