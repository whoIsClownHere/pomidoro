import * as app from "firebase/app";
import * as auth from "firebase/auth";
import * as db from "firebase/firestore";
import { checkRevision } from "./cloud.js";
// Public web app configuration used by the owner's Habit Tracker.
// This client never reads the Hendle "main" document.
const firebaseConfig = {
  apiKey: "AIzaSyDePMT6RKXEHE0yRv4d7yCP0OZVrr3qG74",
  authDomain: "habits-1111.firebaseapp.com",
  projectId: "habits-1111",
  storageBucket: "habits-1111.firebasestorage.app",
  messagingSenderId: "303122471649",
  appId: "1:303122471649:web:be1e609b25df27447a35a0",
  measurementId: "G-RRF9PPL1GX",
};

// Test builds are generated separately. The production build has no emulator switch.

export function prepareLogin() {
  const client = app.initializeApp(
    __EMULATOR__
      ? {
          projectId: "demo-pomidoro",
          apiKey: "demo-api-key",
          authDomain: "demo-pomidoro.firebaseapp.com",
        }
      : firebaseConfig,
    "pomidoro",
  );
  const login = auth.initializeAuth(client, {
    persistence: auth.inMemoryPersistence,
    popupRedirectResolver: auth.browserPopupRedirectResolver,
  });
  const store = db.getFirestore(client);
  if (__EMULATOR__) {
    auth.connectAuthEmulator(login, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
    db.connectFirestoreEmulator(store, "127.0.0.1", 8088);
  }
  return async () => {
    const provider = new auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const { user } = __EMULATOR__
      ? await auth.signInWithCredential(
          login,
          auth.GoogleAuthProvider.credential(
            JSON.stringify({
              sub: __TEST_USER__,
              email: __TEST_USER__,
              email_verified: true,
            }),
          ),
        )
      : await auth.signInWithPopup(login, provider);
    if (!user.uid) throw Error("Sign in again.");
    const ref = db.doc(store, "users", user.uid, "habitData", "pomidoro-v1");
    return {
      uid: user.uid,
      email: user.email,
      read: async () => (await db.getDocFromServer(ref)).data() || null,
      watch: (accept, fail) =>
        db.onSnapshot(
          ref,
          { includeMetadataChanges: true },
          (snapshot) => {
            if (
              !snapshot.metadata.hasPendingWrites &&
              !snapshot.metadata.fromCache
            )
              accept(snapshot.data() || null);
          },
          fail,
        ),
      push: async (doc, version) =>
        db.runTransaction(store, async (tx) => {
          const snapshot = await tx.get(ref);
          checkRevision(snapshot.data(), version);
          tx.set(ref, doc);
        }),
      close: () => auth.signOut(login),
    };
  };
}
