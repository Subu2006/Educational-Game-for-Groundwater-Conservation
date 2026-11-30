// client/src/components/FutureVisionModal.jsx
// "See the Future" Mode: Deterministic 1 / 5 / 10 / 20-Year Trajectory Projection
import React from 'react';
import { X, FastForward, AlertTriangle, TrendingUp, Info } from 'lucide-react';

export default function FutureVisionModal({ isOpen, onClose, data, loading }) {
  if (!isOpen) return null;

  const horizons = data?.horizons || [];

  // Build SVG path helper for 1/5/10/20 year water table comparison
  const chartW = 540;
  const chartH = 180;
  const padL = 42;
  const padR = 20;
  const padT = 16;
  const padB = 28;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const xPos = (idx) => padL + (idx / Math.max(1, horizons.length - 1)) * innerW;
  const yPos = (mbgl) => padT + (Math.min(48, Math.max(2, mbgl)) / 48) * innerH;

  const bauPath = horizons
    .map((h, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i)} ${yPos(h.businessAsUsual.waterTableMbgl)}`)
    .join(' ');
  const stratPath = horizons
    .map((h, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i)} ${yPos(h.currentStrategy.waterTableMbgl)}`)
    .join(' ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 text-cyan-400">
          <FastForward className="w-6 h-6" />
          <div>
            <h3 className="text-xl font-bold text-white">Future Vision: Multi-Decade Trajectory</h3>
            <p className="text-xs text-slate-400">
              Comparing Business-As-Usual (No Further Interventions) vs Your Current Enacted Policy Mix
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-400">Simulating 80 seasonal hydrological turns...</div>
        ) : (
          <>
            {/* Dual Trajectory SVG Chart */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-slate-300">Projected Water Table Depth (mbgl — Lower is Healthier)</span>
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5 text-rose-400">
                    <span className="w-3 h-0.5 bg-rose-400 inline-block" /> No Action (BAU)
                  </span>
                  <span className="flex items-center gap-1.5 text-teal-400">
                    <span className="w-3 h-0.5 bg-teal-400 inline-block" /> Current Strategy
                  </span>
                </div>
              </div>

              <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-44">
                {[10, 20, 30, 40, 45].map((m) => (
                  <g key={m}>
                    <line
                      x1={padL}
                      y1={yPos(m)}
                      x2={chartW - padR}
                      y2={yPos(m)}
                      stroke={m === 45 ? '#f43f5e' : '#1e293b'}
                      strokeDasharray={m === 45 ? '4 4' : undefined}
                    />
                    <text x="4" y={yPos(m) + 3} fill="#64748b" fontSize="9" fontFamily="monospace">
                      {m}m
                    </text>
                  </g>
                ))}

                {horizons.length > 1 && (
                  <>
                    <path d={bauPath} fill="none" stroke="#fb7185" strokeWidth="2.5" strokeDasharray="5 4" />
                    <path d={stratPath} fill="none" stroke="#2dd4bf" strokeWidth="3" />
                  </>
                )}

                {horizons.map((h, i) => (
                  <g key={h.year}>
                    <circle cx={xPos(i)} cy={yPos(h.businessAsUsual.waterTableMbgl)} r="4" fill="#fb7185" />
                    <circle cx={xPos(i)} cy={yPos(h.currentStrategy.waterTableMbgl)} r="4.5" fill="#2dd4bf" />
                    <text x={xPos(i) - 12} y={chartH - 6} fill="#94a3b8" fontSize="10" fontFamily="monospace">
                      +{h.year} Yr
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* Horizon Comparison Table */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {horizons.map((h) => (
                <div key={h.year} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                  <div className="font-bold text-cyan-300 font-mono">Year +{h.year}</div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Your Strategy</span>
                    <span className="text-base font-bold text-teal-400 font-mono">
                      {h.currentStrategy.waterTableMbgl} mbgl
                    </span>
                    <span className="text-[11px] text-slate-300 block">
                      Score: {h.currentStrategy.sustainabilityScore}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-800">
                    <span className="text-[10px] text-slate-500 block">Without Policy (BAU)</span>
                    <span className="text-sm font-bold text-rose-400 font-mono">
                      {h.businessAsUsual.waterTableMbgl} mbgl
                    </span>
                    {h.businessAsUsual.collapsed && (
                      <span className="text-[10px] text-rose-400 flex items-center gap-1 mt-0.5">
                        <AlertTriangle className="w-3 h-3" /> Well Collapse
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2">
              <Info className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
              <span>{data?.disclaimer}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
