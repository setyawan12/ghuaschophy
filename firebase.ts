
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyChF_EFQW63aTzSyWoykREZaCv79O09lRI",
    authDomain: "nikkk-60cce.firebaseapp.com",
    projectId: "nikkk-60cce",
    storageBucket: "nikkk-60cce.firebasestorage.app",
    messagingSenderId: "476266213208",
    appId: "1:476266213208:web:7dcd88f6dcfffa04773f2d",
    measurementId: "G-NY2LX73RSQ"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
