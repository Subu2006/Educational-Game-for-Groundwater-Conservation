// client/src/components/PolicyCard.jsx
// Interactive policy decision selection card with pedagogical rationale
import React, { useState } from 'react';
import { Check, Plus, Info, Sprout, Home, Factory, Droplets, ChevronDown, ChevronUp } from 'lucide-react';

export default function PolicyCard({ policy, isSelected, isAlreadyEnacted, onToggle, canAfford }) {
  const [showRationale, setShowRationale] = useState(false);

  const categoryIcons = {
    AGRICULTURE: Sprout,
    DOMESTIC: Home,
    INDUSTRIAL: Factory,
    RECHARGE: Droplets
  };

  const Icon = categoryIcons[policy.category] || Droplets;

  const categoryColors = {
    AGRICULTURE: 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10',
    DOMESTIC: 'border-cyan-500/30 text-cyan-400 bg-cyan-500/10',
    INDUSTRIAL: 'border-purple-500/30 text-purple-400 bg-purple-500/10',
    RECHARGE: 'border-blue-500/30 text-blue-400 bg-blue-500/10'
  };

  return (
    <div
      className={`rounded-xl border p-3.5 transition-all flex flex-col justify-between ${
        isAlreadyEnacted
          ? 'bg-slate-900/40 border-slate-800 opacity-75'
          : isSelected
          ? 'bg-teal-950/40 border-teal-500/50 shadow-lg shadow-teal-500/10 ring-1 ring-teal-500/30'
          : canAfford
          ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
          : 'bg-slate-900/40 border-slate-800/60 opacity-60'
      }`}
    >
      <div>
        {/* Top Badges */}
        <div className="flex items-center justify-between gap-2">
          <span className={`flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border ${categoryColors[policy.category]}`}>
            <Icon className="w-3 h-3" />
            {policy.category}
          </span>
          <span className="font-mono text-xs font-bold text-amber-400">
            ${policy.cost.toLocaleString()}
          </span>
        </div>

        {/* Title & Description */}
        <h4 className="mt-2 text-sm font-bold text-white leading-snug">
          {policy.title}
        </h4>
        <p className="mt-1 text-xs text-slate-300 leading-relaxed">
          {policy.description}
        </p>

        {/* Impact Metric Chips */}
        <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
          {policy.waterSavedMcm && (
            <span className="bg-cyan-950/60 border border-cyan-800 text-cyan-300 px-2 py-0.5 rounded font-mono">
              💧 Saves {policy.waterSavedMcm} MCM/yr
            </span>
          )}
          {policy.rechargeAddedMcm && (
            <span className="bg-teal-950/60 border border-teal-800 text-teal-300 px-2 py-0.5 rounded font-mono">
              🌧️ Recharges +{policy.rechargeAddedMcm} MCM/yr
            </span>
          )}
          {policy.pollutionReducedTds && (
            <span className="bg-purple-950/60 border border-purple-800 text-purple-300 px-2 py-0.5 rounded font-mono">
              🧪 Drops TDS -{policy.pollutionReducedTds} mg/L
            </span>
          )}
        </div>

        {/* Expandable Educational Rationale */}
        <div className="mt-2.5">
          <button
            type="button"
            onClick={() => setShowRationale(!showRationale)}
            className="flex items-center gap-1 text-[11px] font-semibold text-teal-400 hover:text-teal-300"
          >
            <Info className="w-3 h-3" />
            <span>{showRationale ? 'Hide Science Rationale' : 'Why this works (Hydrogeology)'}</span>
            {showRationale ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          {showRationale && (
            <div className="mt-1.5 p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 leading-normal">
              {policy.rationale}
            </div>
          )}
        </div>
      </div>

      {/* Action Select Button */}
      <div className="mt-3 pt-2.5 border-t border-slate-800/80">
        {isAlreadyEnacted ? (
          <span className="block text-center text-xs font-semibold text-teal-400 bg-teal-500/10 py-1.5 rounded-lg border border-teal-500/20">
            ✓ Active Policy
          </span>
        ) : (
          <button
            type="button"
            disabled={!canAfford && !isSelected}
            onClick={() => onToggle(policy.id)}
            className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              isSelected
                ? 'bg-teal-500 text-slate-950 font-bold shadow-md shadow-teal-500/20 hover:bg-teal-400'
                : canAfford
                ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                : 'bg-slate-800/40 text-slate-500 cursor-not-allowed border border-slate-800'
            }`}
          >
            {isSelected ? (
              <>
                <Check className="w-3.5 h-3.5" /> Selected for Turn
              </>
            ) : canAfford ? (
              <>
                <Plus className="w-3.5 h-3.5" /> Enact Policy
              </>
            ) : (
              'Insufficient Budget'
            )}
          </button>
        )}
      </div>
    </div>
  );
}

