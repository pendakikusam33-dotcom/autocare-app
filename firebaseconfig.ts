import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// 1. Import fungsi standar
import { initializeAuth } from "firebase/auth";

// 2. JURUS HACKER: Import seluruh modul firebase/auth, lalu paksa jadi 'any'
import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage";
import * as firebaseAuth from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyD14XNd0y34KSKAUaolca3XwT9abED5hh0", 
  authDomain: "autocareplus-9582e.firebaseapp.com",
  projectId: "autocareplus-9582e",
  storageBucket: "autocareplus-9582e.firebasestorage.app",
  messagingSenderId: "927419644318",
  appId: "1:927419644318:android:bd74d111eca3347a00fe8f"
};

// 3. Inisialisasi Firebase App
const app = initializeApp(firebaseConfig);

// 4. Culik fungsinya dari wujud 'any' biar TypeScript kicep
const { getReactNativePersistence } = firebaseAuth as any;

// 5. Pasang ke Auth lu
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage)
});

// 6. Inisialisasi Firestore
const db = getFirestore(app);

export { auth, db };
