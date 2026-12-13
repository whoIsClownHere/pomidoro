import { build } from "esbuild";
import { chromium, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
const email = "test-" + randomUUID() + "@example.com";
const sdk = await build({
  entryPoints: ["src/firebase-client.js"],
  bundle: true,
  write: false,
  format: "esm",
  define: { __EMULATOR__: "true", __TEST_USER__: JSON.stringify(email) },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const server = spawn(process.execPath, ["scripts/serve.mjs"], {
  env: { ...process.env, PORT: "4191" },
});

const pass = "demo sync test pass";
const errors = [];
const button = (p, name) =>
  p.getByRole("button", { name, exact: true }).first();
async function open(device, first) {
  const ctx = await browser.newContext({});
  const p = await ctx.newPage();
  p.setDefaultTimeout(35000);
  p.on("pageerror", (e) => errors.push(e.message));
  ctx.on("page", (page) => page.setDefaultTimeout(35000));
  await ctx.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (!["127.0.0.1", "localhost"].includes(url.hostname))
      return route.abort();
    if (url.pathname === "/assets/sync.js")
      return route.fulfill({
        contentType: "text/javascript",
        body: sdk.outputFiles[0].text,
      });
    return route.continue();
  });
  await p.goto("http://127.0.0.1:4191");
  await button(p, "Open workspace").click();
  if (first) {
    await p.getByLabel("Quick task").fill("Local task");
    await button(p, "Add").click();
  }
  await button(p, "Cloud").click();
  await button(p, "Sign in with Google").waitFor();
  await button(p, "Sign in with Google").click();
  await expect(
    p.getByLabel("Sync passphrase").or(p.getByRole("alert")),
  ).toBeVisible();
  if (await p.getByRole("alert").count())
    throw Error(await p.getByRole("alert").innerText());
  console.log(device, "Google credential (Auth emulator)");
  return p;
}
async function unlock(p, password) {
  await p.getByLabel("Sync passphrase").fill(password);
  if (await p.getByLabel("Confirm passphrase").count())
    await p.getByLabel("Confirm passphrase").fill(password);
  await button(p, "Check cloud copy").click();
}
async function synced(p) {
  await expect(button(p, "Cloud")).toHaveText("Synced", { timeout: 15000 });
}
try {
  await once(server.stdout, "data");
  const a = await open("A", true);
  await a.getByLabel("Sync passphrase").fill(pass);
  await a.getByLabel("Confirm passphrase").fill("wrong confirmation");
  await button(a, "Check cloud copy").click();
  await expect(a.getByRole("alert")).toContainText("don’t match");
  await unlock(a, pass);
  await button(a, "Enable sync").click();
  await synced(a);
  const b = await open("B", false);
  await unlock(b, "incorrect local pass");
  await expect(b.getByRole("alert")).toContainText("Cannot decrypt", {
    timeout: 10000,
  });
  await unlock(b, pass);
  b.on("dialog", (d) => d.accept());
  await button(b, "Use cloud copy").click();
  await synced(b);
  await button(b, "Today").click();
  await expect(button(b, "Local task")).toBeVisible();
  await b.getByLabel("Quick task").fill("From B");
  await button(b, "Add").click();
  await synced(b);
  await expect(button(a, "Cloud")).toHaveText("Cloud updated", {
    timeout: 15000,
  });
  await button(a, "Refresh cloud").click();
  a.on("dialog", (d) => d.accept());
  await button(a, "Use cloud copy").click();
  await synced(a);
  await button(a, "Today").click();
  await expect(button(a, "From B")).toBeVisible();
  await button(a, "Cloud").click();
  await button(a, "Disconnect").click();
  await expect(button(a, "Sign in with Google")).toBeVisible();
  expect(errors).toEqual([]);
  console.log(
    "PASS: two independent browser profiles, wrong key, upload, pull, remote notification, refresh, disconnect",
  );
} finally {
  server.kill();
  await browser.close();
}
