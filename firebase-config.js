// =========================================================================
// DATA ENTRY APP - DATABASE CONFIGURATION
// =========================================================================
// You can use Google Firebase (Firestore) completely free of charge.
// 
// HOW TO GET YOUR FREE FIREBASE KEYS:
// 1. Visit https://console.firebase.google.com/ and create a free project.
// 2. Click "Web" (the </> icon) to register your web app.
// 3. Copy the firebaseConfig keys and paste them into the object below.
// 4. Click "Firestore Database" -> "Create Database" -> choose "Start in test mode".
//
// NOTE: If you haven't set up Firebase yet, don't worry! 
// The app will automatically work in "Demo / Local Storage" mode so you can
// test entering and viewing data right away.
// =========================================================================

const firebaseConfig = {
    apiKey: "AIzaSyCw8aN0ZlpczDdtGMur1I9IeIYa6btARyQ",
    authDomain: "maulik-wedding-tracker.firebaseapp.com",
    projectId: "maulik-wedding-tracker",
    storageBucket: "maulik-wedding-tracker.firebasestorage.app",
    messagingSenderId: "1003948135014",
    appId: "1:1003948135014:web:8188d4428a0b47574a13a7",
    measurementId: "G-C4FQXDHK8X"
};

// Check if Firebase keys are set by user
const isFirebaseConfigured = () => {
    return firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY";
};

// Unified Data Layer (Works with Firebase Firestore or LocalStorage fallback)
const DB = {
    isCloudReady() {
        return isFirebaseConfigured() && window.firebaseDb;
    },

    // Save a new record
    async addRecord(record) {
        if (this.isCloudReady()) {
            const { collection, addDoc, serverTimestamp } = window.firebaseModules;
            const docRef = await addDoc(collection(window.firebaseDb, "entries"), {
                ...record,
                createdAt: serverTimestamp(),
                submittedAt: new Date().toISOString()
            });
            return { id: docRef.id, ...record };
        } else {
            // Local fallback
            const localEntries = JSON.parse(localStorage.getItem("data_entries") || "[]");
            const newRecord = {
                id: "local_" + Date.now(),
                ...record,
                submittedAt: new Date().toISOString()
            };
            localEntries.unshift(newRecord);
            localStorage.setItem("data_entries", JSON.stringify(localEntries));
            return newRecord;
        }
    },

    // Get all records
    async getRecords() {
        if (this.isCloudReady()) {
            const { collection, getDocs, query, orderBy } = window.firebaseModules;
            try {
                const q = query(collection(window.firebaseDb, "entries"), orderBy("createdAt", "desc"));
                const querySnapshot = await getDocs(q);
                const records = [];
                querySnapshot.forEach((doc) => {
                    records.push({ id: doc.id, ...doc.data() });
                });
                return records;
            } catch (err) {
                // If index or createdAt orderBy fails initially, fallback to simple fetch
                console.warn("Retrying fetch without order clause...", err);
                const querySnapshot = await getDocs(collection(window.firebaseDb, "entries"));
                const records = [];
                querySnapshot.forEach((doc) => {
                    records.push({ id: doc.id, ...doc.data() });
                });
                return records.reverse();
            }
        } else {
            // Local fallback
            return JSON.parse(localStorage.getItem("data_entries") || "[]");
        }
    },

    // Update an existing record
    async updateRecord(id, updatedData) {
        if (this.isCloudReady()) {
            const { doc, updateDoc } = window.firebaseModules;
            await updateDoc(doc(window.firebaseDb, "entries", id), {
                ...updatedData,
                updatedAt: window.firebaseModules.serverTimestamp ? window.firebaseModules.serverTimestamp() : new Date().toISOString()
            });
            return true;
        } else {
            let localEntries = JSON.parse(localStorage.getItem("data_entries") || "[]");
            const index = localEntries.findIndex(item => item.id === id);
            if (index !== -1) {
                localEntries[index] = {
                    ...localEntries[index],
                    ...updatedData,
                    updatedAt: new Date().toISOString()
                };
                localStorage.setItem("data_entries", JSON.stringify(localEntries));
            }
            return true;
        }
    },

    // Delete a record
    async deleteRecord(id) {
        if (this.isCloudReady()) {
            const { doc, deleteDoc } = window.firebaseModules;
            await deleteDoc(doc(window.firebaseDb, "entries", id));
            return true;
        } else {
            let localEntries = JSON.parse(localStorage.getItem("data_entries") || "[]");
            localEntries = localEntries.filter(item => item.id !== id);
            localStorage.setItem("data_entries", JSON.stringify(localEntries));
            return true;
        }
    }
};

window.DB = DB;
window.firebaseConfig = firebaseConfig;
window.isFirebaseConfigured = isFirebaseConfigured;
