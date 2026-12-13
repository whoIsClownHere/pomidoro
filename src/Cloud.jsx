import { useMemo, useEffect, useRef, useState } from "react";
import { backup, readBackup } from "./backup";
import { derive, seal, unseal, loadGoogle, saltForWorkspace } from "./cloud";

function describe(error) {
  if (error.code === "permission-denied")
    return "Firestore denied access. Check the owner rules for the Pomidoro document.";
  if (error.code === "auth/unauthorized-domain")
    return "This host needs to be added to Firebase Authentication’s authorized domains.";
  if (error.name === "OperationError")
    return "Cannot decrypt this copy. Check your passphrase.";
  return error.message || "Sync paused. Check your connection.";
}

// A tab only starts outgoing sync after an explicit choice. Remote changes never
// replace a local workspace in the background, including while a timer is running.
export function useCloud(data, tasks, apply) {
  const local = useMemo(() => backup(data, tasks), [data, tasks]);
  const [connect, prepare] = useState(null);
  const [account, sign] = useState(null);
  const [sync, set] = useState(null);
  const [error, fail] = useState("");
  const [waiting, wait] = useState(false);
  const [changed, notify] = useState(false);
  const sending = useRef(null);
  const active = useRef(false);

  async function run(action) {
    if (active.current) return;
    active.current = true;
    wait(true);
    fail("");
    try {
      await action();
    } catch (err) {
      fail(describe(err));
    } finally {
      active.current = false;
      wait(false);
    }
  }
  async function unlock(pass) {
    const doc = await account.read();
    const salt = doc ? doc.salt : saltForWorkspace();
    const key = await derive(pass, salt);
    await inspect(key, salt, doc);
  }
  async function inspect(key, salt, doc) {
    if (doc && (!doc.version || doc.salt !== salt))
      throw Error("Unknown cloud copy. Disconnect and check your account.");
    const snapshot = doc
      ? readBackup(await unseal(doc, key, account.uid))
      : null;
    const text = snapshot ? backup(snapshot.data, snapshot.tasks) : null;
    set({
      key,
      salt,
      version: doc?.version || null,
      snapshot,
      text,
      enabled: !!text && text === local,
    });
    notify(false);
  }
  async function push() {
    const doc = await seal(local, sync.key, sync.salt, account.uid);
    sending.current = doc.version;
    try {
      await account.push(doc, sync.version);
      set({
        ...sync,
        enabled: true,
        version: doc.version,
        text: local,
        snapshot: null,
      });
    } finally {
      sending.current = null;
    }
  }
  useEffect(() => {
    if (!sync || changed || waiting || error) return;
    return account.watch(
      (doc) => {
        const id = doc?.version || null;
        if (id !== sync.version && (!sending.current || id !== sending.current))
          notify(true);
      },
      (err) => fail(describe(err)),
    );
  }, [account, sync, changed, waiting, error]);
  useEffect(() => {
    if (!sync?.enabled || sync.text === local || changed || waiting || error)
      return;
    const handle = setTimeout(() => run(push), 1000);
    return () => clearTimeout(handle);
  }, [local, changed, sync, waiting, error]);
  const pending = sync?.enabled && sync.text !== local;
  const status = error
    ? "Check sync"
    : changed
      ? "Cloud updated"
      : waiting || pending
        ? "Syncing…"
        : sync?.enabled
          ? "Synced"
          : "Cloud";
  return {
    status,
    error,
    waiting,
    account,
    sync,
    changed,
    connect,
    prepare: () =>
      run(async () => {
        const login = await loadGoogle();
        prepare(() => login);
      }),
    login: () => run(async () => sign(await connect())),
    unlock: (pass) => run(() => unlock(pass)),
    refresh: () =>
      run(async () => inspect(sync.key, sync.salt, await account.read())),
    upload: () => run(push),
    download: () => {
      apply(sync.snapshot);
      set({ ...sync, enabled: true });
    },
    logout: () =>
      run(async () => {
        await account.close();
        sign(null);
        set(null);
        notify(false);
      }),
  };
}

export function CloudPanel({ cloud, busy }) {
  const { sync, waiting, account, error, changed } = cloud;
  const locked = location.protocol === "file:" || !window.isSecureContext;
  const copy = sync?.snapshot;
  return (
    <section className="cloud-panel">
      <header>
        <h2>Google sync</h2>
        <small>{account?.email || "Local workspace"}</small>
      </header>
      {locked ? (
        <p>
          Cloud sync needs the app on HTTPS or localhost. Run npm ci and then
          npm run dev in the project directory, or keep using local backups in
          Today → Customize.
        </p>
      ) : (
        <>
          {!account ? (
            <>
              <p>
                Connect this tab to sync tasks, habits, goals and completed
                sessions. Your timer stays on this device.
              </p>
              <button
                className="solid"
                disabled={waiting}
                onClick={cloud.connect ? cloud.login : cloud.prepare}
              >
                {cloud.connect ? "Sign in with Google" : "Load Google sign-in"}
              </button>
            </>
          ) : (
            <>
              {!sync ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    cloud.unlock(e.currentTarget.elements.pass.value);
                  }}
                >
                  <label>
                    Sync passphrase
                    <input
                      name="pass"
                      minLength="12"
                      type="password"
                      autoComplete="off"
                      required
                    />
                  </label>
                  <small>
                    Use a unique passphrase of at least 12 characters. Keep it
                    safe and use it on both devices. It cannot be recovered.
                    Never enter your Google password here.
                  </small>
                  <button disabled={waiting}>Check cloud copy</button>
                </form>
              ) : (
                <>
                  {changed ? (
                    <p>
                      Another device made changes. Automatic uploads are paused.
                    </p>
                  ) : sync.enabled ? (
                    <p>
                      Changes upload automatically while this tab is open.
                      Review incoming changes before applying them here.
                    </p>
                  ) : (
                    <>
                      {copy ? (
                        <p>
                          Cloud copy · {copy.tasks.length} tasks,{" "}
                          {copy.data.items.length} habits and goals,{" "}
                          {copy.data.sessions.length} sessions. Choose which
                          version to keep. Export a backup in Today → Customize
                          first.
                        </p>
                      ) : (
                        <p>
                          No cloud copy yet. Start encrypted sync with this
                          device’s workspace.
                        </p>
                      )}
                      <div className="tools">
                        {copy && (
                          <button
                            disabled={waiting || !!busy}
                            onClick={() => {
                              if (
                                confirm(
                                  "Replace local workspace with the cloud copy?",
                                )
                              )
                                cloud.download();
                            }}
                          >
                            Use cloud copy
                          </button>
                        )}
                        <button
                          disabled={waiting}
                          onClick={() => {
                            if (
                              !copy ||
                              confirm(
                                "Replace cloud copy with this device’s data?",
                              )
                            )
                              cloud.upload();
                          }}
                        >
                          {copy ? "Use this device" : "Enable sync"}
                        </button>
                      </div>
                      {busy && copy && (
                        <small>
                          Finish or reset the timer before loading a copy.
                        </small>
                      )}
                    </>
                  )}
                  <button disabled={waiting} onClick={cloud.refresh}>
                    Refresh cloud
                  </button>
                </>
              )}
              <button disabled={waiting} onClick={cloud.logout}>
                Disconnect
              </button>
              <small>
                Disconnecting leaves the local workspace on this device. Use a
                private browser profile.
              </small>
            </>
          )}
          {waiting && <small role="status">Connecting…</small>}
          {error && <p role="alert">{error}</p>}
        </>
      )}
    </section>
  );
}
