'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle2, Cloud, RefreshCw, XCircle } from 'lucide-react';

interface HealthStatus {
  mode: 'cloud' | 'self_hosted_sqlite' | 'demo';
  localSqliteReady?: boolean;
  localSqliteVersion?: number | null;
  lanSyncUrl?: string;
  supabaseConfigured: boolean;
  supabaseReachable: boolean | null;
  twilioConfigured: boolean;
  timestamp?: string;
}

export function CloudReadinessPanel() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(false);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as HealthStatus;
        setHealth(data);
      }
    } catch {
      // Ignore transient probe failures
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  return (
    <div className="p-6 rounded-3xl glass-panel border border-indigo-500/30 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Cloud className="w-4 h-4 text-cyan-400" />
            <span>Step 8: Live Cloud Services Readiness</span>
          </h3>
          <p className="text-xs text-slate-400">
            Live environment probe from <code className="text-cyan-300">/api/health</code>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void checkHealth()}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 self-start disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Re-check Connection</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-300">Shared Local SQLite DB</span>
            {health?.localSqliteReady ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <XCircle className="w-4 h-4 text-amber-400" />
            )}
          </div>
          <div className="text-[11px] text-slate-400">
            {health?.localSqliteReady
              ? `Active (v${health.localSqliteVersion}) • ${health.lanSyncUrl || 'http://localhost:3000'}`
              : 'Initializing local SQLite store'}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-300">Auth & Disk Storage</span>
            {health?.localSqliteReady ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <XCircle className="w-4 h-4 text-slate-500" />
            )}
          </div>
          <div className="text-[11px] text-slate-400">
            {health?.localSqliteReady
              ? 'SQLite Auth + /uploads/ Ready'
              : 'Initializing local SQLite auth'}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-300">Twilio Live SMS</span>
            {health?.twilioConfigured ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <XCircle className="w-4 h-4 text-amber-400" />
            )}
          </div>
          <div className="text-[11px] text-slate-400">
            {health?.twilioConfigured
              ? 'Twilio credentials loaded'
              : 'Demo simulation mode active'}
          </div>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-300 space-y-1.5">
        <div className="font-bold text-white">Local SQLite Status:</div>
        <ol className="list-decimal list-inside space-y-1 text-slate-400">
          <li>
            Database stored locally at <code className="text-cyan-300">web/data/servicesync.db</code> via <code className="text-cyan-300">node:sqlite</code>.
          </li>
          <li>
            All Web (<code className="text-cyan-300">:3000</code>) and Mobile/Expo (<code className="text-cyan-300">:8081</code>) portals share the same SQLite backend and <code className="text-cyan-300">web/public/uploads/</code>.
          </li>
        </ol>
      </div>
    </div>
  );
}
