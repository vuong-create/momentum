import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { addSample, describeSample, sampleLabels, setSampleTaskCompleted, type LabStore, type SampleKind } from "./labStore";

const actions: [SampleKind, string][] = [
  ["trainingBlock", "Add sample block"], ["workout", "Log sample workout"], ["task", "Add sample task"],
  ["habit", "Check off sample habit"], ["transaction", "Add sample transaction"],
];

function watchNetwork(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

function SampleRecords({ store, busy, run }: {
  store: LabStore; busy: boolean; run: (action: () => Promise<unknown>, message: string) => void;
}) {
  const result = useLiveQuery(() => store.records.orderBy("createdAt").reverse().toArray()
    .then(rows => ({ rows, failed: false }), () => ({ rows: [], failed: true })), [store]);
  const hasBlock = result?.rows.some(row => row.kind === "trainingBlock");

  return <>
    <section aria-labelledby="samples" className="lab-panel">
      <h2 id="samples">Create sample data</h2>
      <p>Add a block before logging a sample workout. The other samples can be added in any order.</p>
      <div className="lab-actions">{actions.map(([kind, label]) => <button key={kind} disabled={busy || !result || result.failed ||
        (kind === "workout" && !hasBlock) || (kind === "trainingBlock" && hasBlock)}
        onClick={() => run(() => addSample(store, kind), "Sample saved on this device.")}>{label}</button>)}</div>
    </section>
    <section aria-labelledby="records" className="lab-panel">
      <h2 id="records">Sample records {result && !result.failed && <small>{result.rows.length}</small>}</h2>
      {result?.failed ? <p role="alert">Could not read the lab database. Check browser storage permissions.</p> : !result ? <p>Loading samples…</p> : !result.rows.length ? <p>No samples yet.</p> :
        <ul>{result.rows.map(record => <li key={record.id}>
          <div><strong>{record.title}</strong><small>{sampleLabels[record.kind]} · {record.day} · {describeSample(record)}</small></div>
          <div className="lab-actions">
            {record.kind === "task" && <button disabled={busy} onClick={() => run(
              () => setSampleTaskCompleted(store, record, !record.completed), "Sample task updated on this device."
            )}>{record.completed ? "Reopen task" : "Complete task"}</button>}
            {record.kind !== "trainingBlock" && <button disabled={busy} onClick={() => run(
              () => store.records.delete(record.id), "Sample removed from this device."
            )} aria-label={`Remove ${record.title}`}>Remove</button>}
          </div>
        </li>)}</ul>}
    </section>
  </>;
}

export default function Lab({ store }: { store: LabStore }) {
  const cloud = store.cloud;
  const online = useSyncExternalStore(watchNetwork, () => navigator.onLine);
  const [user, setUser] = useState(cloud?.currentUser.value);
  const [sync, setSync] = useState(cloud?.syncState.value);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const pending = useRef(false);

  useEffect(() => {
    let mounted = true;
    const account = cloud?.currentUser.subscribe(setUser);
    const state = cloud?.syncState.subscribe(setSync);
    void store.db.open().then(() => { if (mounted) setReady(true); }, () => {
      if (mounted) setError("Could not open the sample database. Check browser storage permissions.");
    });
    return () => { mounted = false; account?.unsubscribe(); state?.unsubscribe(); };
  }, [store, cloud]);

  function run(action: () => Promise<unknown>, success: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    void action().then(() => setMessage(success), (cause: unknown) =>
      setError(cause instanceof Error ? cause.message : "The action did not complete.")
    ).finally(() => { pending.current = false; setBusy(false); });
  }

  const signedIn = !!user?.isLoggedIn;
  const status = !cloud ? "Local only · no cloud configured" : !signedIn ? "Sign in to connect" : !online ? "Offline · changes stay on this device until reconnect" :
    sync?.phase === "in-sync" ? "Up to date" : sync?.phase === "error" ? "Sync needs attention" : "Waiting for sync";

  return <main className="lab">
    <header><span className="lab-tag">MOMENTUM / SAMPLE DATA ONLY</span><h1>Sync Lab</h1>
      <p>Test the same small set of records on your phone and Mac. This page never opens your real Momentum database.</p>
    </header>
    <section className="lab-panel" aria-labelledby="connection"><h2 id="connection">Connection</h2>
      <p role="status">{status}</p>
      {cloud?.options?.databaseUrl && <p>Test database: <strong>{new URL(cloud.options.databaseUrl).hostname}</strong></p>}
      {signedIn && user?.email && <p>Signed in as {user.email}</p>}
      {cloud && <div className="lab-actions">
        {!signedIn ? <button disabled={!ready || busy || !online} onClick={() => run(() => cloud.login(), "Signed in.")}>Sign in with email</button> :
          <button disabled={busy || !online} onClick={() => run(() => cloud.sync({ purpose: "pull", wait: true }), "Sync check finished.")}>Sync now</button>}
      </div>}
      {signedIn && sync?.phase === "error" && <p role="alert">{sync.error?.message ?? "Try syncing again when connected."}</p>}
      {!cloud && <p>Local samples are separate and won’t be uploaded if you configure Dexie Cloud later.</p>}
      {error && <p role="alert">{error}</p>}
      <p aria-live="polite">{message}</p>
    </section>
    {ready && (!cloud || signedIn) && <SampleRecords store={store} busy={busy} run={run} />}
  </main>;
}
