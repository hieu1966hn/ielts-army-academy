
import { db } from "../firebaseConfig";
import { collection, addDoc, getDocs, query, orderBy, Timestamp } from "firebase/firestore";
import { TestResult } from "../types";

const COLLECTION_NAME = "test_results";
const LOCAL_STORAGE_KEY = "ielts_history";

export const DataService = {
  /**
   * Save a test result to either Firebase (if connected) or LocalStorage.
   */
  saveResult: async (result: TestResult): Promise<void> => {
    let savedToFirebase = false;

    // 1. Try Firebase
    if (db) {
      try {
        await addDoc(collection(db, COLLECTION_NAME), {
            ...result,
            createdAt: Timestamp.now()
        });
        savedToFirebase = true;
      } catch (error) {
        console.warn("Firebase save failed (using LocalStorage fallback):", error);
        // Fallback continues to LocalStorage logic below
      }
    }

    if (savedToFirebase) return;

    // 2. Fallback: LocalStorage
    try {
        const existing = localStorage.getItem(LOCAL_STORAGE_KEY);
        const history = existing ? JSON.parse(existing) : [];
        const newHistory = [result, ...history];
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newHistory));
    } catch (e) {
        console.error("LocalStorage save failed:", e);
    }
  },

  /**
   * Get history from either Firebase or LocalStorage.
   */
  getHistory: async (): Promise<TestResult[]> => {
    // 1. Try Firebase
    if (db) {
      try {
        const q = query(collection(db, COLLECTION_NAME), orderBy("createdAt", "desc"));
        const querySnapshot = await getDocs(q);
        const results: TestResult[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data() as any;
          // Remove Firestore specific fields
          delete data.createdAt; 
          results.push(data as TestResult);
        });
        return results;
      } catch (error) {
        console.warn("Firebase fetch failed (using LocalStorage fallback):", error);
        // Fallback continues to LocalStorage logic below
      }
    }

    // 2. Fallback: LocalStorage
    try {
        const existing = localStorage.getItem(LOCAL_STORAGE_KEY);
        return existing ? JSON.parse(existing) : [];
    } catch (e) {
        console.error("LocalStorage fetch failed:", e);
        return [];
    }
  },

  /**
   * Clear history
   */
  clearHistory: async (): Promise<void> => {
      // If using Firebase, we warn that cloud data remains
      if (db) {
         console.warn("Clearing history only affects LocalStorage. Cloud data remains on Firestore.");
      }
      localStorage.removeItem(LOCAL_STORAGE_KEY);
  }
};
