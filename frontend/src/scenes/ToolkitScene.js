import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { LEVELS, REPOS, TOOL_GROUPS } from "@/data/tools";

const ALL = TOOL_GROUPS.flatMap((g) => g.tools);
const fileUrl = (repo, path) => `${REPOS[repo].url}/tree/${REPOS[repo].branch}/${path}`;

/** Yarn from the chosen tool to every project whose code proves it. */
function Yarn({ board, active }) {
  const [paths, setPaths] = useState([]);

  const measure = useCallback(() => {
    const el = board.current;
    if (!el || getComputedStyle(el.querySelector(".pins")).position === "static") return setPaths([]);
    const base = el.getBoundingClientRect();
    const from = el.querySelector(`[data-tool="${active.id}"]`)?.getBoundingClientRect();
    if (!from) return setPaths([]);
    const x1 = from.right - base.left - 6;
    const y1 = from.top + from.height / 2 - base.top;
    return setPaths(
      Object.keys(active.proof).map((repo) => {
        const pin = el.querySelector(`[data-pin="${repo}"]`).getBoundingClientRect();
        const x2 = pin.left - base.left + 9;
        const y2 = pin.top - base.top + 16;
        const sag = 34 + Math.abs(y2 - y1) * 0.12;
        const mid = (x1 + x2) / 2;
        return { repo, d: `M${x1} ${y1} C ${mid} ${y1 + sag}, ${mid} ${y2 + sag}, ${x2} ${y2}`, x1, y1 };
      })
    );
  }, [active, board]);

  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    const ro = new ResizeObserver(measure);
    ro.observe(board.current);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [board, measure]);

  return (
    <svg className="yarn" aria-hidden="true">
      {paths.map((p) => (
        <g key={`${active.id}-${p.repo}`}>
          <path className="yarn-shadow" d={p.d} transform="translate(3 7)" />
          <path className="yarn-line" d={p.d} pathLength="1" />
        </g>
      ))}
      {paths[0] && <circle cx={paths[0].x1} cy={paths[0].y1} r="5" />}
    </svg>
  );
}

export default function ToolkitScene() {
  const board = useRef(null);
  const [active, setActive] = useState(() => ALL.find((t) => t.id === "fastapi"));
  const proofs = Object.entries(active.proof);

  return (
    <div className="toolkit" data-testid="toolkit-content">
      <header className="toolkit-head">
        <h2 className="display">What I work with, and where to check</h2>
        <p>Pick a tool to see which projects use it. The links open the actual files.</p>
        <dl className="levels">
          {Object.entries(LEVELS).map(([k, l]) => (
            <div key={k} className={`lv-${k}`}>
              <dt>{l.label}</dt>
              <dd>{l.hint}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="board" ref={board}>
        <div className="groups">
          {TOOL_GROUPS.map((g) => (
            <section key={g.id} aria-labelledby={`tg-${g.id}`}>
              <h3 id={`tg-${g.id}`}>{g.title}</h3>
              <ul>
                {g.tools.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      data-tool={t.id}
                      className={`tag lv-${t.level}`}
                      aria-pressed={active.id === t.id}
                      onClick={() => setActive(t)}
                      onPointerEnter={(e) => e.pointerType === "mouse" && setActive(t)}
                    >
                      {t.name}
                      <span className="sr-only">, {LEVELS[t.level].label.toLowerCase()}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <ul className="pins" aria-label="Projects">
          {Object.entries(REPOS).map(([id, r]) => {
            const path = active.proof[id];
            return (
              <li key={id} data-pin={id} className={path ? "is-on" : ""}>
                <strong>{r.name}</strong>
                {path ? (
                  <a href={fileUrl(id, path)} target="_blank" rel="noopener noreferrer" title={path}>
                    {path.split("/").slice(-2).join("/")} <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                ) : (
                  <span>not used here</span>
                )}
              </li>
            );
          })}
        </ul>
        <Yarn board={board} active={active} />
      </div>

      <div className="tool-card" aria-live="polite" data-testid="tool-card">
        <h3 className="display">{active.name}</h3>
        <p className="tool-level">{LEVELS[active.level].label}</p>
        <p>{active.use}</p>
        <p className="tool-proof">
          {proofs.map(([repo, path]) => (
            <a key={repo} href={fileUrl(repo, path)} target="_blank" rel="noopener noreferrer">
              {REPOS[repo].name} <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          ))}
        </p>
      </div>
    </div>
  );
}
