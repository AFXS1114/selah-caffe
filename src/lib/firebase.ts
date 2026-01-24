import { initializeApp, getApp, getApps } from "firebase/app";
import { getAnalytics } from "firebase/analytics";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDkUxBliQZwTVqCwfY7FvnXhWUvLrGW_kE",
  authDomain: "selah-d3bbd.firebaseapp.com",
  projectId: "selah-d3bbd",
  storageBucket: "selah-d3bbd.firebasestorage.app",
  messagingSenderId: "631880353172",
  appId: "1:631880353172:web:ba667142e56a060f927b81",
  measurementId: "G-PJTBTK735W"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

let analytics;
if (typeof window !== "undefined") {
  analytics = getAnalytics(app);
}

export { app, analytics };
