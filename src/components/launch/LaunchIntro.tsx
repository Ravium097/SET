import { useEffect, useState } from "react";
import "./launch.css";

export function LaunchIntro({ ready }: { ready: boolean }) {
  const [finished, setFinished] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const timer = setTimeout(
      () => setFinished(true),
      reduced ? 0 : 2200
    );
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready || !finished) return;
    const timer = setTimeout(() => setVisible(false), 350);
    return () => clearTimeout(timer);
  }, [ready, finished]);

  if (!visible) return null;

  return (
    <div
      className={`base-launch ${ready && finished ? "launch-exit" : ""}`}
      role="status"
      aria-label="BASE loading"
    >
      <div className="launch-content">
        <svg className="launch-mark" viewBox="0 0 100 100"
          aria-hidden="true">
          <rect className="launch-part a" x="25" y="25" width="13" height="50"/>
          <rect className="launch-part b" x="38" y="25" width="37" height="13"/>
          <rect className="launch-part c" x="38" y="62" width="37" height="13"/>
          <rect className="launch-part d" x="46" y="44" width="29" height="12"/>
        </svg>
        <div className="launch-tag">
          BUILT AROUND YOU.
        </div>
      </div>
    </div>
  );
}
