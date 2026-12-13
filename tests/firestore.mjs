import { readFile } from "node:fs/promises";
import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  runTransaction,
  deleteDoc,
  setLogLevel,
} from "firebase/firestore";
import {
  saltForWorkspace,
  derive,
  seal,
  unseal,
  checkRevision,
} from "../src/cloud.js";
setLogLevel("silent");
let env, alice, ref, doc1, key;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-pomidoro",
    firestore: {
      host: "127.0.0.1",
      port: 8088,
      rules: await readFile("firestore.rules", "utf8"),
    },
  });
  await env.clearFirestore();
  alice = env.authenticatedContext("alice").firestore();
  ref = doc(alice, "users/alice/habitData/pomidoro-v1");
  const salt = saltForWorkspace();
  key = await derive("example test secret", salt);
  doc1 = await seal('{"session":"personal"}', key, salt, "alice");
});
after(() => env?.cleanup());
test("owner can save and read the encrypted snapshot", async () => {
  await assertSucceeds(setDoc(ref, doc1));
  const saved = (await getDoc(ref)).data();
  assert.equal(await unseal(saved, key, "alice"), '{"session":"personal"}');
});
test("anonymous and unrelated accounts cannot read or write", async () => {
  for (const ctx of [
    env.unauthenticatedContext(),
    env.authenticatedContext("bob"),
  ]) {
    const other = doc(ctx.firestore(), ref.path);
    await assertFails(getDoc(other));
    await assertFails(setDoc(other, doc1));
  }
});
test("no lists, unknown fields, impersonation, salt change, delete or sibling writes", async () => {
  await assertFails(getDocs(collection(alice, "users/alice/habitData")));
  for (const patch of [
    { plain: "secret" },
    { payload: "" },
    { ownerUid: "bob" },
    { salt: saltForWorkspace() },
  ])
    await assertFails(
      setDoc(ref, { ...doc1, version: crypto.randomUUID(), ...patch }),
    );
  await assertFails(deleteDoc(ref));
  await assertFails(setDoc(doc(alice, "users/alice/habitData/main"), doc1));
});
test("two clients cannot commit changes against the same revision", async () => {
  const client = env.authenticatedContext("alice").firestore();
  const write = async (db, text) => {
    const dest = doc(db, ref.path);
    const next = await seal(text, key, doc1.salt, "alice");
    await runTransaction(db, async (tx) => {
      checkRevision((await tx.get(dest)).data(), doc1.version);
      tx.set(dest, next);
    });
  };
  const results = await Promise.allSettled([
    write(alice, "one"),
    write(client, "two"),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.match(
    results.find((r) => r.status === "rejected").reason.message,
    /another device/,
  );
});
