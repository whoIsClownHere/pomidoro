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

// Keep the timer usable from file:// and offline. No Google SDK code runs
// until the user visits Cloud over HTTPS or localhost.
let login;
let attempts = 0;
export async function loadGoogle() {
  if (!login) {
    const url = new URL("./assets/sync.js", document.baseURI);
    if (attempts++) url.searchParams.set("retry", String(attempts));
    const sdk = await import(/* @vite-ignore */ url.href);
    login ??= sdk.prepareLogin();
  }
  return login;
}
