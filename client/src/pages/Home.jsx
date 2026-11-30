// client/src/pages/Home.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Layers,
  Shield,
  Bot,
  Calculator,
  ArrowRight,
  CloudRain,
  Sparkles,
  BookOpen,
  FlaskConical,
  Users,
  Droplets,
  ExternalLink,
  Compass
} from 'lucide-react';

export default function Home({ onOpenSyllabus }) {
  const [roofArea, setRoofArea] = useState(120);
  const [rainMm, setRainMm] = useState(850);
  const quickHarvestLiters = Math.round(roofArea * rainMm * 0.85);

  return (
    <div className="space-y-20 pb-16">
      {/* 1. HERO SECTION */}
      <section className="relative pt-12 sm:pt-20 pb-12 overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-teal-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5 text-teal-400" />
            <span>AquaQuest: Guardians of the Hidden Aquifer</span>
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
            <span className="text-slate-400">INT222 Capstone Platform</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
            Make the Invisible Visible: <br />
            <span className="water-text-gradient">Groundwater Conservation Game</span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Every drop has a story. Command a 2.5D Phaser watershed with Subsurface Aquifer X-Ray vision, solve pollution mysteries in the Hydro-Lab, and collaborate live in Shared Basin classrooms.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to="/sanctuary"
              className="px-6 py-3 rounded-xl text-sm font-extrabold bg-gradient-to-r from-amber-400 via-teal-400 to-cyan-400 hover:brightness-110 text-slate-950 shadow-lg shadow-amber-500/20 transition-all hover:scale-105 flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              Play PRANA: Living Oasis
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/simulator"
              className="px-5 py-3 rounded-xl text-sm font-bold bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 shadow-lg shadow-teal-500/20 transition-all hover:scale-105 flex items-center gap-2"
            >
              <Layers className="w-4 h-4" />
              2.5D Simulator
            </Link>

            <Link
              to="/drop-by-drop"
              className="px-5 py-3 rounded-xl text-sm font-bold bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/40 flex items-center gap-2 transition-all"
            >
              <Droplets className="w-4 h-4 text-sky-400" />
              Drop-by-Drop Physics Arcade
            </Link>

            <Link
              to="/missions"
              className="px-5 py-3 rounded-xl text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 flex items-center gap-2"
            >
              <Shield className="w-4 h-4 text-cyan-400" />
              8-Chapter World Map
            </Link>

            <Link
              to="/hydro-lab"
              className="px-5 py-3 rounded-xl text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-500/30 flex items-center gap-2"
            >
              <FlaskConical className="w-4 h-4 text-cyan-400" />
              Hydro-Lab & Detective
            </Link>

            <Link
              to="/village-3d"
              className="px-5 py-3 rounded-xl text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-sky-300 border border-sky-500/30 flex items-center gap-2"
            >
              <Compass className="w-4 h-4 text-sky-400" />
              3D Village Explorer
            </Link>

            <button
              onClick={onOpenSyllabus}
              className="px-4 py-3 rounded-xl text-sm font-semibold bg-slate-900/60 hover:bg-slate-800 text-teal-300 border border-teal-500/30 flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4 text-teal-400" />
              INT222 Syllabus
            </button>
          </div>

          {/* Verified Real-World CGWB 2025 Indicators */}
          <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-3 text-left">
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="text-[11px] text-slate-400 font-medium">Annual Recharge (CGWB 2025)</span>
              <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-white">448.52 BCM</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Extractable limit: 407.75 BCM across India.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="text-[11px] text-slate-400 font-medium">Agricultural Draft</span>
              <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-teal-400">~85%</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Of extracted groundwater irrigates crops.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="text-[11px] text-slate-400 font-medium">Over-Exploited Units</span>
              <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-rose-400">730 / 6,762</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Assessment units mining fossil reserves (2025).</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="text-[11px] text-slate-400 font-medium">National SOE Average</span>
              <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-cyan-400">60.63%</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Hides acute regional stress &gt;150%.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SIX CORE GAME & PLATFORM MODES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">All-in-One Connected Experiences</h2>
          <p className="text-sm text-slate-400 mt-2">
            Explore → Feel → Restore → Learn → Measure Real-World Impact.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link to="/sanctuary" className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-teal-950/40 border border-amber-400/35 hover:border-amber-300 transition-all group shadow-lg">
            <Sparkles className="w-7 h-7 text-amber-300 mb-3" />
            <h3 className="text-base font-bold text-white">PRANA: Living Oasis Game</h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Real-time living valley diorama with adaptive Web Audio soundscape, cloud-bursts, leak combos, Baoli revival, Zen mode &amp; 1-click real pledges.
            </p>
          </Link>

          <Link to="/simulator" className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-teal-500/40 transition-all group">
            <Layers className="w-7 h-7 text-teal-400 mb-3" />
            <h3 className="text-base font-bold text-white">Phaser 2.5D Split X-Ray World</h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Toggle Surface ↔ Underground X-Ray view, watch Darcy cones of depression, run Future Vision (+20 yrs), and discover hidden stepwells.
            </p>
          </Link>

          <Link to="/hydro-lab" className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/40 transition-all group">
            <FlaskConical className="w-7 h-7 text-cyan-400 mb-3" />
            <h3 className="text-base font-bold text-white">Hydro-Lab & Pollution Detective</h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Experiment with soil lithology & Ghyben-Herzberg saltwater wedges at 60fps, or sample piezometers to crack contamination mysteries.
            </p>
          </Link>

          <Link to="/classroom" className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-indigo-500/40 transition-all group">
            <Users className="w-7 h-7 text-indigo-400 mb-3" />
            <h3 className="text-base font-bold text-white">Shared Basin Co-Op Arena</h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Negotiate as Farmer, Mayor, Industrialist & Hydrologist sharing one live Socket.IO aquifer under teacher-triggered El Niño shocks.
            </p>
          </Link>

          <Link to="/drop-by-drop" className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-sky-500/40 transition-all group">
            <Droplets className="w-7 h-7 text-sky-400 mb-3" />
            <h3 className="text-base font-bold text-white">Drop-by-Drop Soil Carver Game</h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              60fps particle physics puzzle across 5 Indian watersheds: carve channels, stack clay dams, purify plumes in Bio-Filters & collect 15 Dewdrop Stars.
            </p>
          </Link>

          <a href="/standalone/aquaquest_live_platform.html" target="_blank" rel="noreferrer" className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-emerald-500/40 transition-all group">
            <ExternalLink className="w-7 h-7 text-emerald-400 mb-3" />
            <h3 className="text-base font-bold text-white">Offline HTML5 Portable Edition</h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Launch the standalone browser editions (<em>AquaQuest Live Platform</em> & <em>Drop-by-Drop HTML</em>) directly without requiring network DB setup.
            </p>
          </a>
        </div>
      </section>

      {/* 3. INTERACTIVE MINI-RWH CALCULATOR */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 shadow-2xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex-1 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-semibold">
                <Calculator className="w-3.5 h-3.5" /> Quick Rooftop RWH Estimator
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-white">Calculate Rainwater Harvesting Potential</h3>
              <div className="space-y-4 pt-2">
                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Roof Area: <strong>{roofArea} m²</strong></span>
                    <span className="text-slate-400">({Math.round(roofArea * 10.76)} sq.ft)</span>
                  </div>
                  <input type="range" min="30" max="1000" step="10" value={roofArea} onChange={(e) => setRoofArea(Number(e.target.value))} className="w-full accent-teal-400" />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Annual Rainfall: <strong>{rainMm} mm</strong></span>
                  </div>
                  <input type="range" min="200" max="2200" step="50" value={rainMm} onChange={(e) => setRainMm(Number(e.target.value))} className="w-full accent-teal-400" />
                </div>
              </div>
            </div>

            <div className="w-full md:w-72 p-5 rounded-xl bg-slate-950/80 border border-teal-500/30 text-center">
              <span className="text-xs text-slate-400">Annual Recharge Potential</span>
              <div className="my-2 font-mono text-3xl font-extrabold text-teal-400">
                {quickHarvestLiters.toLocaleString()}
                <span className="text-xs font-sans text-slate-400 block font-normal">Liters / Year</span>
              </div>
              <Link to="/water-audit" className="mt-4 px-3 py-1.5 rounded-lg text-xs font-bold bg-teal-500/15 text-teal-300 border border-teal-500/30 flex items-center justify-center gap-1.5">
                Full Institutional Audit <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
