/** Runs `cb` once the page has loaded and the browser is idle. Returns a cancel function. */
export function afterLoad(cb) {
  let stopped = false;
  const run = () => {
    if (stopped) return;
    const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 60));
    idle(() => !stopped && cb(), { timeout: 1500 });
  };
  if (document.readyState === "complete") run();
  else window.addEventListener("load", run, { once: true });
  return () => {
    stopped = true;
    window.removeEventListener("load", run);
  };
}
