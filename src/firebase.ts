import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyAfdvRTqrzkn3Lo9VLxfYb84orf8sQakoM",
    authDomain: "sporthet-40ca7.firebaseapp.com",
    projectId: "sporthet-40ca7",
    storageBucket: "sporthet-40ca7.firebasestorage.app",
    messagingSenderId: "470513674034",
    appId: "1:470513674034:web:90a32bde17237cfd89592b",
    measurementId: "G-X28WVNLKS1"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const MATCHES_COLLECTION = "matches";
