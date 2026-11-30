// client/src/components/AquiferVisualizer.jsx
// Interactive Hydrogeological Cross-Section & Dynamic Groundwater Canvas
import React, { useState } from 'react';
import { CloudRain, Sun, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export default function AquiferVisualizer({ state }) {
  const [hoveredLayer, setHoveredLayer] = useState(null);

  const {
    currentWaterTable = 22.0, // mbgl
    season = 'MONSOON',
    stageOfExtraction = 85.0,
    waterQualityTds = 450,
    enactedPolicies = []
  } = state || {};

  // Map water table depth (2m to 50m) to visual SVG coordinates (Y: 110px to 320px)
  // 0m ground surface is at Y=100px. Maximum depth 50m is at Y=330px.
  const depthClamped = Math.min(48, Math.max(3, currentWaterTable));
  const waterTableY = 110 + ((depthClamped - 2) / 46) * 200;

  // Has recharge or drip policies active?
  const hasRWH = enactedPolicies.includes('DOM_ROOFTOP_RWH');
  const hasCheckDam = enactedPolicies.includes('IND_CHECK_DAMS_WATERSHED');
  const hasDrip = enactedPolicies.includes('AGRI_DRIP_IRRIGATION');
  const hasZLD = enactedPolicies.includes('IND_ZERO_LIQUID_DISCHARGE');

  // Season visual attributes
  const isMonsoon = season === 'MONSOON';
  const isDrought = season === 'DROUGHT_SHOCK' || season === 'SUMMER';

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl flex flex-col">
      {/* Top Header / Weather Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 text-xs">
        <div className="flex items-center gap-2">
          {isMonsoon ? (
            <span className="flex items-center gap-1.5 text-cyan-300 font-semibold bg-cyan-950/60 border border-cyan-800/60 px-2 py-0.5 rounded-full">
              <CloudRain className="w-3.5 h-3.5 animate-bounce" /> High Infiltration Monsoon
            </span>
          ) : isDrought ? (
            <span className="flex items-center gap-1.5 text-amber-300 font-semibold bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded-full">
              <Sun className="w-3.5 h-3.5 text-amber-400" /> High Evaporation / Deficit Season
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-slate-300 font-semibold bg-slate-800 px-2 py-0.5 rounded-full">
              <Sun className="w-3.5 h-3.5 text-yellow-400" /> Post-Monsoon Rabi Equilibrium
            </span>
          )}
          <span className="text-slate-400">| SOE: <strong className={stageOfExtraction > 100 ? 'text-rose-400' : 'text-teal-400'}>{stageOfExtraction}%</strong></span>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-300">
          <span className="font-mono bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700">
            Water Table: <span className="text-teal-300 font-bold">{currentWaterTable.toFixed(1)} mbgl</span>
          </span>
          <span className="font-mono bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700 hidden sm:inline">
            TDS: <span className={waterQualityTds > 600 ? 'text-amber-400 font-bold' : 'text-slate-200'}>{Math.round(waterQualityTds)} mg/L</span>
          </span>
        </div>
      </div>

      {/* Main Hydrogeological Canvas (SVG) */}
      <div className="relative w-full h-[360px] sm:h-[400px] select-none bg-gradient-to-b from-sky-950/50 via-slate-900 to-slate-950">
        <svg viewBox="0 0 800 400" className="w-full h-full" preserveAspectRatio="none">
          <defs>
            {/* Water Gradient */}
            <linearGradient id="aquiferWaterGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#0369a1" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#082f49" stopOpacity="0.98" />
            </linearGradient>

            {/* Deep mineral leaching gradient if deep */}
            <linearGradient id="bedrockGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>

            {/* Pattern for sand / gravel stratum */}
            <pattern id="strataDots" width="16" height="16" patternUnits="userSpaceOnUse">
              <circle cx="3" cy="3" r="1" fill="#64748b" opacity="0.3" />
              <circle cx="11" cy="9" r="1.2" fill="#94a3b8" opacity="0.25" />
            </pattern>
          </defs>

          {/* 1. SKY / ATMOSPHERE (Y: 0 to 100) */}
          <rect x="0" y="0" width="800" height="100" fill={isMonsoon ? '#0f172a' : isDrought ? '#1c1917' : '#0c2340'} />
          
          {/* Sun / Clouds */}
          {isMonsoon ? (
            <g opacity="0.85">
              <path d="M 80 40 Q 110 20 140 40 Q 170 30 190 50 Q 150 70 80 50 Z" fill="#334155" />
              <path d="M 400 35 Q 430 15 470 35 Q 510 25 540 50 Q 480 65 400 50 Z" fill="#475569" />
              {/* Rain Streaks */}
              <line x1="100" y1="60" x2="90" y2="95" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="4 6" opacity="0.6" />
              <line x1="160" y1="65" x2="150" y2="95" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="4 6" opacity="0.7" />
              <line x1="430" y1="55" x2="420" y2="95" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="4 6" opacity="0.6" />
              <line x1="500" y1="60" x2="490" y2="95" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="4 6" opacity="0.7" />
            </g>
          ) : (
            <circle cx="680" cy="40" r="22" fill={isDrought ? '#f59e0b' : '#38bdf8'} opacity="0.9" />
          )}

          {/* 2. GROUND SURFACE INFRASTRUCTURE (Y: 55 to 100) */}
          {/* Farm Fields (Left sector X: 20 to 260) */}
          <rect x="20" y="88" width="240" height="12" fill="#15803d" rx="2" />
          {/* Crops / Trees */}
          <g>
            <path d="M 40 88 Q 45 70 50 88 Q 55 68 60 88" stroke="#4ade80" strokeWidth="2.5" fill="none" />
            <path d="M 80 88 Q 85 70 90 88 Q 95 68 100 88" stroke="#4ade80" strokeWidth="2.5" fill="none" />
            <path d="M 120 88 Q 125 70 130 88 Q 135 68 140 88" stroke="#4ade80" strokeWidth="2.5" fill="none" />
            <path d="M 160 88 Q 165 70 170 88 Q 175 68 180 88" stroke="#4ade80" strokeWidth="2.5" fill="none" />
            {hasDrip && (
              <line x1="30" y1="87" x2="200" y2="87" stroke="#000" strokeWidth="2" strokeDasharray="2 6" />
            )}
          </g>

          {/* Check Dam in Ravine (X: 250 to 320) */}
          <rect x="250" y="85" width="60" height="15" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
          {hasCheckDam ? (
            <path d="M 255 85 Q 280 82 305 85" stroke="#38bdf8" strokeWidth="4" fill="none" />
          ) : null}

          {/* Urban Settlement (Middle sector X: 330 to 520) */}
          <rect x="340" y="65" width="35" height="35" fill="#1e293b" stroke="#334155" />
          <rect x="385" y="55" width="45" height="45" fill="#0f172a" stroke="#334155" />
          <rect x="440" y="70" width="30" height="30" fill="#1e293b" stroke="#334155" />
          {/* Windows */}
          <rect x="395" y="62" width="6" height="6" fill="#38bdf8" opacity="0.8" />
          <rect x="410" y="62" width="6" height="6" fill="#38bdf8" opacity="0.8" />
          <rect x="395" y="75" width="6" height="6" fill="#38bdf8" opacity="0.8" />
          <rect x="410" y="75" width="6" height="6" fill="#38bdf8" opacity="0.8" />
          {hasRWH && (
            <path d="M 385 55 L 430 55 L 430 85 L 435 95" stroke="#22d3ee" strokeWidth="2" fill="none" strokeDasharray="3 3" />
          )}

          {/* Industrial Factory (Right sector X: 540 to 680) */}
          <polygon points="560,95 560,75 580,85 580,75 600,85 600,95" fill="#334155" />
          <rect x="610" y="68" width="40" height="27" fill="#1e293b" />
          {hasZLD ? (
            <circle cx="630" cy="80" r="6" fill="#10b981" opacity="0.7" />
          ) : (
            <circle cx="630" cy="80" r="6" fill="#f43f5e" opacity="0.7" />
          )}

          {/* 3. GROUND SURFACE LINE (Y = 100) */}
          <line x1="0" y1="100" x2="720" y2="100" stroke="#78350f" strokeWidth="3" />

          {/* 4. VADOSE ZONE (Unsaturated Soil & Porous Strata: Y: 100 to waterTableY) */}
          <rect
            x="0"
            y="100"
            width="720"
            height={Math.max(10, waterTableY - 100)}
            fill="#3e2723"
            opacity="0.9"
            onMouseEnter={() => setHoveredLayer('VADOSE')}
            onMouseLeave={() => setHoveredLayer(null)}
            className="cursor-pointer transition-colors"
          />
          <rect
            x="0"
            y="100"
            width="720"
            height={Math.max(10, waterTableY - 100)}
            fill="url(#strataDots)"
            pointerEvents="none"
          />

          {/* Active Recharge Percolation Particles */}
          {(hasRWH || hasCheckDam || isMonsoon) && (
            <g opacity="0.8">
              <circle cx="280" cy="115" r="2.5" fill="#38bdf8" />
              <circle cx="282" cy="135" r="2" fill="#38bdf8" />
              <circle cx="430" cy="118" r="2" fill="#38bdf8" />
              <circle cx="432" cy="140" r="2" fill="#38bdf8" />
              <circle cx="100" cy="120" r="1.5" fill="#38bdf8" />
              <circle cx="180" cy="130" r="1.5" fill="#38bdf8" />
            </g>
          )}

          {/* 5. PHREATIC WATER TABLE & SATURATED UNCONFINED AQUIFER */}
          {/* Animated Water Body (Y: waterTableY to 360) */}
          <g
            onMouseEnter={() => setHoveredLayer('AQUIFER')}
            onMouseLeave={() => setHoveredLayer(null)}
            className="cursor-pointer"
          >
            {/* Upper Water Table Wave with Cone of Depression near farm borewell */}
            <path
              d={`M 0 ${waterTableY} 
                 Q 90 ${waterTableY + (stageOfExtraction > 95 ? 18 : 4)} 130 ${waterTableY + (stageOfExtraction > 95 ? 24 : 6)} 
                 Q 170 ${waterTableY + (stageOfExtraction > 95 ? 18 : 4)} 260 ${waterTableY} 
                 Q 400 ${waterTableY - 3} 540 ${waterTableY} 
                 Q 630 ${waterTableY + 2} 720 ${waterTableY} 
                 L 720 360 L 0 360 Z`}
              fill="url(#aquiferWaterGrad)"
            />

            {/* Water table phreatic surface line */}
            <path
              d={`M 0 ${waterTableY} 
                 Q 90 ${waterTableY + (stageOfExtraction > 95 ? 18 : 4)} 130 ${waterTableY + (stageOfExtraction > 95 ? 24 : 6)} 
                 Q 170 ${waterTableY + (stageOfExtraction > 95 ? 18 : 4)} 260 ${waterTableY} 
                 Q 400 ${waterTableY - 3} 540 ${waterTableY} 
                 Q 630 ${waterTableY + 2} 720 ${waterTableY}`}
              stroke="#38bdf8"
              strokeWidth="2.5"
              fill="none"
              strokeDasharray="8 3"
            />
          </g>

          {/* Agricultural Borewell Tube descending from farm into water */}
          <rect x="127" y="90" width="6" height={waterTableY + 30} fill="#64748b" stroke="#334155" />
          {/* Pump Motor on Surface */}
          <rect x="123" y="82" width="14" height="8" fill="#e11d48" rx="1" />

          {/* 6. IMPERMEABLE BEDROCK / AQUITARD (Y: 360 to 400) */}
          <rect
            x="0"
            y="360"
            width="720"
            height="40"
            fill="url(#bedrockGrad)"
            onMouseEnter={() => setHoveredLayer('BEDROCK')}
            onMouseLeave={() => setHoveredLayer(null)}
            className="cursor-pointer"
          />
          <text x="20" y="382" fill="#64748b" fontSize="11" fontWeight="600" letterSpacing="1">
            IMPERMEABLE CRYSTALLINE BASEMENT BEDROCK
          </text>

          {/* 7. OBSERVATION PIEZOMETER WELL GAUGE (Right Column X: 730 to 790) */}
          <g>
            <rect x="735" y="20" width="45" height="360" fill="#090d16" stroke="#1e293b" rx="6" />
            <text x="742" y="38" fill="#94a3b8" fontSize="8" fontWeight="bold">mbgl</text>

            {/* Depth Tick Marks */}
            {[
              { m: 0, y: 100 },
              { m: 10, y: 145 },
              { m: 20, y: 190 },
              { m: 30, y: 235 },
              { m: 40, y: 280 },
              { m: 50, y: 325 }
            ].map((tick) => (
              <g key={tick.m}>
                <line x1="735" y1={tick.y} x2="745" y2={tick.y} stroke="#475569" strokeWidth="1" />
                <text x="748" y={tick.y + 3} fill="#64748b" fontSize="8" fontFamily="monospace">
                  {tick.m}m
                </text>
              </g>
            ))}

            {/* Live Water Level Float Indicator in Piezometer */}
            <rect
              x="737"
              y={waterTableY}
              width="41"
              height={Math.max(5, 360 - waterTableY)}
              fill="#0284c7"
              opacity="0.8"
              rx="2"
            />
            {/* Float Marker Needle */}
            <polygon
              points={`730,${waterTableY} 736,${waterTableY - 4} 736,${waterTableY + 4}`}
              fill="#38bdf8"
            />
          </g>
        </svg>

        {/* Dynamic Tooltip on Hover */}
        {hoveredLayer && (
          <div className="absolute bottom-3 left-4 right-20 bg-slate-900/95 border border-slate-700 p-3 rounded-xl shadow-2xl backdrop-blur-md text-xs z-30 transition-all">
            {hoveredLayer === 'VADOSE' && (
              <div>
                <span className="font-bold text-amber-300">Vadose Zone (Unsaturated Soil & Regolith)</span>
                <p className="text-slate-300 mt-0.5">
                  The aerated zone between ground surface and water table. Soil moisture and root systems operate here. Rainwater percolates through gravity drainage to recharge the aquifer below.
                </p>
              </div>
            )}
            {hoveredLayer === 'AQUIFER' && (
              <div>
                <span className="font-bold text-teal-300">Phreatic Water Table & Unconfined Aquifer</span>
                <p className="text-slate-300 mt-0.5">
                  Currently at <strong>{currentWaterTable.toFixed(1)} meters below ground level</strong>. Heavy agricultural tube well extraction causes a local "cone of depression" that dries up surrounding shallow dug wells.
                </p>
              </div>
            )}
            {hoveredLayer === 'BEDROCK' && (
              <div>
                <span className="font-bold text-indigo-300">Hard-Rock Basement (Deep Aquitard)</span>
                <p className="text-slate-300 mt-0.5">
                  Low permeability granitic/basaltic bedrock. When the water table falls below 30 mbgl, water extraction draws from deep micro-fractures, releasing dissolved Fluoride and Arsenic into community drinking water.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Hydrogeological Status Legend Footer */}
      <div className="px-4 py-2 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-400" />
            <span>Water Table Line (Darcy Head)</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span>Over-Extraction Cone of Depression</span>
          </span>
        </div>
        <div className="text-slate-400 text-right">
          Hydrologic Formula: <code className="text-teal-400">ΔHead = (Recharge - Draft) / (Area × Sy)</code>
        </div>
      </div>
    </div>
  );
}

