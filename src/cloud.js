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

const encoder = new TextEncoder();
function encode(bytes) {
  let str = "";
  for (let i = 0; i < bytes.length; i += 8192)
    str += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(str);
}
const decode = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
export const saltForWorkspace = () =>
  encode(crypto.getRandomValues(new Uint8Array(16)));

export async function derive(passphrase, salt) {
  const raw = await crypto.subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: decode(salt), iterations: 600000, hash: "SHA-256" },
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
const params = (iv, uid, version) => ({
  name: "AES-GCM",
  iv: decode(iv),
  additionalData: encoder.encode("pomidoro-v1/" + uid + "/" + version),
});
export async function seal(text, key, salt, uid) {
  const iv = encode(crypto.getRandomValues(new Uint8Array(12)));
  const version = crypto.randomUUID();
  const result = await crypto.subtle.encrypt(
    params(iv, uid, version),
    key,
    encoder.encode(text),
  );
  const payload = encode(new Uint8Array(result));
  if (payload.length > 950000)
    throw Error("Workspace too large for sync. Export a JSON backup.");
  return { iv, salt, version, payload, ownerUid: uid };
}
export async function unseal(doc, key, uid) {
  const plain = await crypto.subtle.decrypt(
    params(doc.iv, uid, doc.version),
    key,
    decode(doc.payload),
  );
  return new TextDecoder().decode(plain);
}

export function checkRevision(remote, expected) {
  if ((remote?.version ?? null) !== expected || (remote && !remote.version))
    throw Error(
      "Cloud changed on another device. Refresh cloud before continuing.",
    );
}

let sdk;
export async function loadGoogle() {
  if (sdk) return sdk;
  const base = "https://www.gstatic.com/firebasejs/12.12.1/firebase-";
  const [app, auth, db] = await Promise.all(
    ["app", "auth", "firestore"].map(
      (name) => import(/* @vite-ignore */ base + name + ".js"),
    ),
  );
  const client = app.initializeApp(firebaseConfig, "pomidoro");
  const login = auth.initializeAuth(client, {
    persistence: auth.inMemoryPersistence,
    popupRedirectResolver: auth.browserPopupRedirectResolver,
  });
  const store = db.getFirestore(client);
  sdk = async () => {
    const provider = new auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const { user } = await auth.signInWithPopup(login, provider);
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
  return sdk;
}
