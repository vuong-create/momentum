import { useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import useExperience from "../../experience/useExperience";
import { changePomodoro, readOpenPomodoro } from "./pomodoroService";

// Stay mounted while switching pages, so the end cue isn't tied to the timer screen.
export default function PomodoroWatcher() {
  const session = useLiveQuery(readOpenPomodoro);
  const { playFeedback } = useExperience();
  const id = session?.status === "running" ? session.id : undefined;
  const deadline = session?.deadline;
  useEffect(() => {
    if (id === undefined || deadline === undefined) return;
    let timeout: ReturnType<typeof setTimeout>;
    const check = () => {
      clearTimeout(timeout);
      const delay = deadline - Date.now();
      if (delay > 0) {
        timeout = setTimeout(check, delay);
        return;
      }
      void changePomodoro(id, "complete").then(completed => {
        if (completed) playFeedback("focus-phase");
      }).catch(() => { /* Leave the saved deadline intact; a later focus can retry. */ });
    };
    check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [deadline, id, playFeedback]);
  return null;
}
