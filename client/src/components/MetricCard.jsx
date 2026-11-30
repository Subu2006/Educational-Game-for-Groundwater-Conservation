// client/src/components/MetricCard.jsx
import React from 'react';

export default function MetricCard({ label, value, unit, icon: Icon, color = 'teal', subtext, alert = false }) {
  const colorMap = {
    teal: 'text-teal-400 bg-teal-500/10 border-teal-500/20',
    cyan: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
    blue: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    rose: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    purple: 'text-purple-400 bg-purple-500/10 border-purple-500/20'
  };

  return (
    <div className={`p-3.5 rounded-xl border bg-slate-900/80 transition-all ${alert ? 'border-rose-500/50 shadow-lg shadow-rose-500/10 animate-pulse' : 'border-slate-800'}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        {Icon && (
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center border ${colorMap[color] || colorMap.teal}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-xl sm:text-2xl font-bold tracking-tight text-white font-mono">
          {value}
        </span>
        {unit && <span className="text-xs text-slate-400 font-mono">{unit}</span>}
      </div>

      {subtext && (
        <p className="mt-1 text-[11px] text-slate-400 truncate">
          {subtext}
        </p>
      )}
    </div>
  );
}

