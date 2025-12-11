
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// TODO: Thay thế các giá trị bên dưới bằng thông tin từ Firebase Console của bạn
// Nếu bạn chưa điền thông tin này, ứng dụng sẽ tự động chuyển sang dùng LocalStorage
const firebaseConfig = {
  apiKey: "AIzaSyAC00ASwAwqJaWaHSMjTBcAObU46sig8KA",
  authDomain: "armyielts-b9240.firebaseapp.com",
  projectId: "armyielts-b9240",
  storageBucket: "armyielts-b9240.firebasestorage.app",
  messagingSenderId: "757900377244",
  appId: "1:757900377244:web:fa92a7d5e2986b0ad2c159",
  measurementId: "G-GTYH6L4HCP"
};

// Initialize Firebase only if config is valid (simple check)
let app;
let db;

if (firebaseConfig.apiKey !== "YOUR_API_KEY") {
    try {
        app = initializeApp(firebaseConfig);
        db = getFirestore(app);
        console.log("Firebase initialized successfully");
    } catch (e) {
        console.error("Firebase init failed:", e);
    }
} else {
    console.warn("Firebase config missing. Using LocalStorage fallback.");
}

export { db };
