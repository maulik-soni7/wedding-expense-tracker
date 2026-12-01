# 🚀 QuickData - Multi-Device Data Entry Portal

A lightweight, modern 2-page responsive web app that allows anyone from mobile phones, tablets, or computers to submit entries and view/export records in real time.

Built with **HTML5, Tailwind CSS, and Vanilla JavaScript** — zero server costs, zero npm build steps, and 100% free hosting.

---

## 🌟 Key Features

- **📱 Fully Responsive**: Optimized for smartphones, tablets, and desktops.
- **📄 2 Clean Pages**:
  - `index.html`: Fast purchase & expense data entry form with input validation, auto-date, friendly icons, and success toast alerts.
  - `records.html`: Dynamic submissions table with real-time live search, payment method badges, delete confirmation, and **One-Click CSV Export** (compatible with Excel & Google Sheets).
- **📋 Configured Form Fields**:
  1. **Item Name** (Text)
  2. **Item Category** (Text / Tag)
  3. **Item Estimated Amount** (₹ Number)
  4. **Item Original Amount** (₹ Number)
  5. **Token Amount** (₹ Number)
  6. **Payment Method** (Cash or UPI dropdown)
  7. **Who Paid?** (Payer person/account name)
  8. **From Where?** (Store name or contact person name)
  9. **Contact Person / Store Mobile Number** (Phone)
  10. **Date of Purchase** (Date picker)
- **☁️ Multi-Device Cloud Sync**: Powered by free Google Firebase Firestore (syncs across all devices anywhere in the world).
- **⚡ Instant Local / Demo Mode**: Works immediately in your browser out-of-the-box (using LocalStorage) even before setting up Firebase.

---

## 🚀 How to Run Locally

You can test this right now on your machine:

1. Double-click [index.html](index.html) to open it in Chrome, Edge, or any browser.
2. Enter some test data and submit.
3. Click **"View Entries"** or open [records.html](records.html) to view, search, and export the submitted records.

---

## 🌐 How to Connect Free Cloud Database (Firebase)

To allow users on **different phones/PCs** to see the same data:

1. Go to [Firebase Console](https://console.firebase.google.com/) and sign in with any Google account.
2. Click **"Create a project"** (name it anything, e.g., `my-data-entry`).
3. Click the **Web icon (`</>`)** to add a web app.
4. Copy the `firebaseConfig` object and paste it into [firebase-config.js](firebase-config.js):
   ```javascript
   const firebaseConfig = {
       apiKey: "AIzaSy...",
       authDomain: "my-data-entry.firebaseapp.com",
       projectId: "my-data-entry",
       storageBucket: "my-data-entry.appspot.com",
       messagingSenderId: "...",
       appId: "..."
   };
   ```
5. In the Firebase left sidebar, click **Build** -> **Firestore Database** -> **Create Database**.
6. Select **"Start in test mode"** (allows reads and writes) and choose any location -> click **Done**.

That's it! All devices will now sync live!

---

## 🌍 How to Publish Online for FREE (Any Device Can Access)

### Option 1: Vercel (Easiest & Fastest - 1 Minute)
1. Go to [vercel.com](https://vercel.com) (free signup).
2. Drag and drop this folder, or connect your GitHub repository.
3. Click **Deploy**. Vercel will give you a free permanent live URL like `https://your-site.vercel.app` that anyone can open from any mobile or PC!

### Option 2: Netlify (Drag & Drop - 30 Seconds)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag and drop this project folder.
3. You immediately get a live free URL!

### Option 3: GitHub Pages (100% Free Forever)
1. Push this folder to a GitHub repository.
2. In the repository, go to **Settings** -> **Pages**.
3. Under "Branch", select `main` and `/ (root)` -> Click **Save**.
4. Your site will be live at `https://<your-username>.github.io/<repo-name>/`.
