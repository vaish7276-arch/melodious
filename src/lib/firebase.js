import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAeIlTtFrDA9Tgw4xTQZJyifrKkLBICTJE",
  authDomain: "melodious-vb.firebaseapp.com",
  projectId: "melodious-vb",
  storageBucket: "melodious-vb.firebasestorage.app",
  messagingSenderId: "1036184640265",
  appId: "1:1036184640265:web:9d784e8104a0edde0751d8",
  measurementId: "G-SKQJ7K09F3"
};

// Initialize Firebase only once
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);

export { app, auth };
