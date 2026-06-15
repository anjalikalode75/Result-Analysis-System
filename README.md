# 📊 Result Analysis System

A complete Result Analysis Website built with **pure HTML, CSS, Vanilla JS + Firebase** (Auth, Firestore, Storage). No React, no Vite, no Tailwind, no build step. Just open with VS Code Live Server.

---

## 🚀 1. Firebase Setup Steps

1. Go to [Firebase Console](https://console.firebase.google.com/) and click **Add Project**.
2. Name it `result-analysis` (or anything) → continue → create.
3. In the project dashboard, click the **Web icon `</>`** to register a web app. Give it any nickname → register.
4. Copy the generated `firebaseConfig` object.
5. Open `js/firebase-config.js` and **replace** the placeholder `firebaseConfig` with yours.
6. In the left sidebar of Firebase Console:
   - **Build → Authentication → Get Started → Email/Password → Enable**.
   - **Build → Firestore Database → Create Database → Start in production mode → choose region**.
   - **Build → Storage → Get Started → Next → Done**.
7. Done! Open `index.html` with VS Code's Live Server.

---

## 🗂 2. Firestore Collections Structure

```
users (collection)
  └── {uid} (doc)
        ├── name: string
        ├── email: string
        ├── role: "admin" | "student"
        └── createdAt: ISO string

students (collection)
  └── {auto-id} (doc)
        ├── rollNo: string
        ├── name: string
        ├── email: string         // must match a user's email for student portal
        ├── course: string
        ├── semester: string
        └── createdAt: ISO string

results (collection)
  └── {auto-id} (doc)
        ├── studentId: string        // reference to students/{id}
        ├── semester: string
        ├── subjects: [ { name, marks, maxMarks } ]
        ├── total: number
        ├── maxTotal: number
        ├── percentage: number
        ├── status: "Pass" | "Fail"
        └── createdAt / updatedAt
```

---

## 🔒 3. Firestore Security Rules

Paste this in **Firestore → Rules** tab:

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper: is current user admin?
    function isAdmin() {
      return request.auth != null &&
             get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }

    // Users: anyone signed-in can read own doc, only admin can read all
    match /users/{uid} {
      allow read: if request.auth != null && (request.auth.uid == uid || isAdmin());
      allow create: if request.auth != null && request.auth.uid == uid;
      allow update, delete: if isAdmin();
    }

    // Students: admin full access, signed-in users can read (for portal)
    match /students/{id} {
      allow read: if request.auth != null;
      allow write: if isAdmin();
    }

    // Results: admin full access, signed-in users can read
    match /results/{id} {
      allow read: if request.auth != null;
      allow write: if isAdmin();
    }
  }
}
```

**Storage rules** (default):
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

---

## ▶️ 4. How to Run Locally

1. Install **VS Code** + the **Live Server** extension.
2. Open the `result-analysis` folder in VS Code.
3. Right-click `index.html` → **Open with Live Server**.
4. Sign up an account with role **admin** to access the dashboard.
5. Sign up another with role **student** (use the same email you'll later add to the `students` collection) to test the student portal.

> ⚠️ Don't open `index.html` by double-clicking – Firebase auth requires `http://` not `file://`. Always use Live Server.

---

## 🌐 5. Deployment with Firebase Hosting

1. Install Node.js, then in terminal:
   ```bash
   npm install -g firebase-tools
   firebase login
   ```
2. Inside the `result-analysis` folder:
   ```bash
   firebase init hosting
   ```
   - Select your project.
   - Public directory: **.** (current folder, just press dot then enter)
   - Single-page app? **No**
   - Overwrite index.html? **No**
3. Deploy:
   ```bash
   firebase deploy
   ```
4. Your live URL will be printed (e.g. `https://your-project.web.app`).

---

## 📁 Folder Structure

```
result-analysis/
├── index.html              Landing page
├── login.html              Login
├── signup.html             Signup (admin/student role)
├── forgot-password.html    Password reset
├── dashboard.html          Admin dashboard (stats + charts)
├── students.html           Student CRUD
├── results.html            Result CRUD
├── analytics.html          Detailed result analysis
├── profile.html            Student portal
├── css/
│   ├── style.css
│   └── dashboard.css
├── js/
│   ├── firebase-config.js  ← put your config here
│   ├── auth.js
│   ├── ui.js
│   ├── dashboard.js
│   ├── students.js
│   ├── results.js
│   ├── analytics.js
│   └── profile.js
└── assets/
```

---

## ✨ Features

- ✅ Email/password Auth + role-based redirect (admin → dashboard, student → portal)
- ✅ Forgot password (Firebase reset email)
- ✅ Persistent login session
- ✅ Admin: students CRUD, results CRUD, analytics, CSV export
- ✅ Student: view own results, download printable PDF
- ✅ Vanilla canvas charts (no chart libraries)
- ✅ Glassmorphism, dark mode, toast notifications, fully responsive
- ✅ Print/PDF reports for any result card

Enjoy! 🎉
