import { createRoot } from "react-dom/client";
import Lab from "./Lab";
import { createLabStore } from "./labStore";
import "./syncLab.css";

const root = createRoot(document.getElementById("root")!);
try {
  // Only the named Vercel preview accepts a user-supplied lab URL. The fragment
  // stays in the browser and is not published in Git or sent to the preview host.
  const endpoint = import.meta.env.VITE_MOMENTUM_SYNC_LAB_URL || (import.meta.env.VITE_MOMENTUM_LINKED_SYNC_LAB === true
    ? new URLSearchParams(window.location.hash.slice(1)).get("database") ?? undefined : undefined);
  root.render(<Lab store={createLabStore(endpoint)} />);
} catch (cause) {
  root.render(<main className="lab"><h1>Sync Lab</h1><p role="alert">{cause instanceof Error ? cause.message : "Check the lab configuration."}</p></main>);
}
