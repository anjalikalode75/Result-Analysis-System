// =========================================
// Auth Module - Login, Signup, Logout, Roles
// =========================================
// 🔒 RBAC CHANGES (no UI / no styling / no feature removal):
//   - Only ONE admin account is allowed: ADMIN_EMAIL (see below).
//   - Signup form cannot create an admin. role is hard-coded to "student".
//   - Signing up with the admin email is blocked.
//   - requireAuth() enforces role checks on every protected page.
//     If a student opens an admin URL, they see "Access Denied" and are
//     redirected to their student dashboard (profile.html).
//   - getUserProfile() self-heals: if the predefined admin logs in and
//     somehow has no/incorrect role doc, it is normalized to "admin".
// =========================================
import { auth, db } from './firebase-config.js';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  doc, setDoc, getDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { toast } from './ui.js';

// 🔒 The ONE and ONLY admin account. Change this to your real admin email.
// Create this account ONCE manually in Firebase Console -> Authentication -> Add user,
// or sign it up once and then update its users/{uid} doc to role:"admin" in Firestore.
export const ADMIN_EMAIL = 'admin@resultanalysis.com';

// ----- Signup (students only) -----
// 🔒 CHANGED: signature no longer accepts a `role` argument.
//    Every newly created account is forced to role = "student".
export async function signup(name, email, password) {
  const cleanEmail = (email || '').trim().toLowerCase();

  // 🔒 Block anyone from registering as / impersonating the admin.
  if (cleanEmail === ADMIN_EMAIL.toLowerCase()) {
    throw new Error('This email is reserved. Please use a different email to sign up.');
  }

  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);

  // Always save with role:"student" — never trust client input for role.
  await setDoc(doc(db, 'users', cred.user.uid), {
    name,
    email: cleanEmail,
    role: 'student',
    createdAt: new Date().toISOString()
  });
  return cred.user;
}

// ----- Login -----
export async function login(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const profile = await getUserProfile(cred.user.uid, cred.user.email);
  return { user: cred.user, profile };
}

// ----- Forgot Password -----
export async function forgotPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

// ----- Logout -----
export async function logout() {
  await signOut(auth);
  window.location.href = 'login.html';
}

// ----- Get profile doc with role -----
// 🔒 CHANGED: accepts the auth email so we can self-heal the predefined admin.
export async function getUserProfile(uid, authEmail = null) {
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  let data = snap.exists() ? snap.data() : null;

  const email = (authEmail || data?.email || '').toLowerCase();
  const isPredefinedAdmin = email === ADMIN_EMAIL.toLowerCase();

  // If this is the predefined admin but the doc is missing or has wrong role,
  // create / repair it so the admin is always admin.
  if (isPredefinedAdmin) {
    if (!data) {
      data = {
        name: 'Administrator',
        email,
        role: 'admin',
        createdAt: new Date().toISOString()
      };
      await setDoc(ref, data);
    } else if (data.role !== 'admin') {
      data = { ...data, role: 'admin' };
      await setDoc(ref, data, { merge: true });
    }
    return data;
  }

  // For everyone else: if a doc exists but role is missing/tampered, force "student".
  if (data && data.role !== 'student' && data.role !== 'admin') {
    data = { ...data, role: 'student' };
    await setDoc(ref, { role: 'student' }, { merge: true });
  }
  // 🔒 Extra safety: a non-admin email can NEVER act as admin client-side,
  //    even if Firestore was tampered with.
  if (data && data.role === 'admin' && !isPredefinedAdmin) {
    data = { ...data, role: 'student' };
  }

  return data;
}

// ----- Route guard: requires login, optional role -----
// 🔒 Used on every protected page. Admin pages call requireAuth('admin'),
//    student pages call requireAuth() (any logged-in user).
export function requireAuth(requiredRole = null) {
  return new Promise(resolve => {
    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        window.location.href = 'login.html';
        return;
      }
      const profile = await getUserProfile(user.uid, user.email);
      if (!profile) {
        toast('Profile missing, please contact admin', 'error');
        await logout();
        return;
      }
      if (requiredRole && profile.role !== requiredRole) {
        // 🔒 Student manually typing admin URL -> Access Denied + bounce out.
        toast('Access Denied', 'error');
        setTimeout(() => {
          window.location.href = profile.role === 'admin' ? 'dashboard.html' : 'profile.html';
        }, 1200);
        return;
      }
      resolve({ user, profile });
    });
  });
}

// ----- Redirect after login based on role -----
export function redirectByRole(role) {
  window.location.href = role === 'admin' ? 'dashboard.html' : 'profile.html';
}
