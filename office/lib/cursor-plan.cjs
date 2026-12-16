'use strict';

// The Cursor CLI uses DashboardService for /usage. OpenBot documents the
// Connect JSON fields at github.com/openbot-hub/openbot/blob/main/src/backend/cursor-usage.ts.
// Use the CLI's macOS login only for these two read-only requests. Neither
// a renderer nor an environment variable can change the destination.
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const execute = promisify(execFile);
const service = 'https://api2.cursor.sh/aiserver.v1.DashboardService/';
const maxBytes = 256 * 1024;

async function macLogin() {
  if (process.platform !== 'darwin') return null;
  const {stdout} = await execute('/usr/bin/security', [
    'find-generic-password', '-s', 'cursor-access-token', '-a', 'cursor-user', '-w'
  ], { timeout: 3000, killSignal: 'SIGKILL', maxBuffer: 32 * 1024, env: { LC_ALL: 'C' } });
  return stdout.trim();
}

function epoch(ms) {
  const value = typeof ms === 'string' && /^\d{13}$/.test(ms) ? Number(ms) : ms;
  return Number.isSafeInteger(value) && value >= 1e12 && value <= 1e13 ? value : null;
}

function planReport(usage, plan, observedAt) {
  const data = usage?.planUsage;
  if (!data || !Number.isFinite(observedAt)) return null;
  const start = epoch(usage.billingCycleStart), resetAt = epoch(usage.billingCycleEnd);
  if (start && start > observedAt + 120000 || resetAt && resetAt <= observedAt) return null;
  const windowMinutes = start && resetAt ? Math.round((resetAt-start)/60000) || null : null;
  const windows = [];
  function add(slot, label, usedPercent) {
    if (!Number.isFinite(usedPercent) || usedPercent < 0) return;
    windows.push({slot,label,usedPercent:Math.min(100,usedPercent),windowMinutes,resetAt});
  }
  add('primary','Total',data.totalPercentUsed);
  if (plan?.isMerged !== true) {
    add('secondary','Auto',data.autoPercentUsed);
    add('tertiary','API',data.apiPercentUsed);
  }
  return windows.length ? {available:true,source:'cursor-cli',observedAt,stale:false,windows} : null;
}

function createCursorPlanReader({login=macLogin, request=globalThis.fetch, now=Date.now}={}) {
  let retryLoginAt = 0;
  return async function readCursorPlan() {
    const at = now();
    if (at < retryLoginAt) return null;
    // Never persist or log credentials, provider responses, or child errors.
    const token = await Promise.resolve().then(login).catch(()=>null);
    if (typeof token !== 'string' || !token || /\s/.test(token)) {
      retryLoginAt = at + 5 * 60000;
      return null;
    }
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),8000);
    timer.unref?.();
    async function read(method) {
      const response = await request(service + method, {
        method:'POST', redirect:'error', signal:controller.signal,
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:'{}'
      });
      if (!response.ok || Number(response.headers.get('content-length')) > maxBytes) return null;
      let size = 0;
      const parts = [];
      for await (const chunk of response.body) {
        size += chunk.length;
        if (size > maxBytes) return null;
        parts.push(chunk);
      }
      return JSON.parse(Buffer.concat(parts).toString());
    }
    try {
      const [usage, plan] = await Promise.all([read('GetCurrentPeriodUsage'),read('GetPlanInfo').catch(()=>null)]);
      return planReport(usage,plan,at);
    } catch { return null; }
    finally { clearTimeout(timer); controller.abort(); }
  };
}

module.exports = {createCursorPlanReader, planReport};
