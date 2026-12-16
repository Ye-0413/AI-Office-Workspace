'use strict';

// One clock for the lifetime of the app, including while the renderer sleeps.
// The quota service also shares in-flight requests with the manual refresh.
function startCursorPoll({ quotas, onRefresh, env = process.env, timers = globalThis }) {
  if (env.MINI_OFFICE_DATA_DIR || env.MINI_OFFICE_SMOKE_REPORT) return () => {};
  let stopped = false, pending = false;
  async function check() {
    if (stopped || pending) return;
    pending = true;
    try {
      const result = await quotas.refresh('cursor');
      if (!stopped && result.ok) onRefresh();
    } catch {
      // Keep the last measurement and retry on the next scheduled tick.
    } finally {
      pending = false;
    }
  }
  const timer = timers.setInterval(check, 30000);
  timer.unref?.();
  void check();
  return () => {
    if (stopped) return;
    stopped = true;
    timers.clearInterval(timer);
  };
}

module.exports = { startCursorPoll };
