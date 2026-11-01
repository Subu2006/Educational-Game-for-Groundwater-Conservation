// client/src/pages/Home.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Droplets,
  Layers,
  Shield,
  HelpCircle,
  Users,
  Bot,
  Calculator,
  ArrowRight,
  TrendingDown,
  CloudRain,
  Sprout,
  CheckCircle2,
  Sparkles,
  Award,
  BookOpen
} from 'lucide-react';

export default function Home({ onOpenAuth, onOpenSyllabus }) {
  // Quick mini-calculator state
  const [roofArea, setRoofArea] = useState(120);
  const [rainMm, setRainMm] = useState(850);
  const quickHarvestLiters = Math.round(roofArea * rainMm * 0.85);

  return (
    <div className="space-y-20 pb-16">
      {/* 1. HERO SECTION */}
      <section className="relative pt-12 sm:pt-20 pb-12 overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-teal-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          {/* Tagline Pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-semibold mb-6 animate-float">
            <Sparkles className="w-3.5 h-3.5 text-teal-400" />
            <span>Advanced Web Development (INT222) Capstone Project</span>
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
            <span className="text-slate-400">Full-Stack Educational Game</span>
          </div>

          {/* Main Title */}
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
            Master the Underground: <br />
            <span className="water-text-gradient">Groundwater Conservation & Management</span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Step into the shoes of a watershed hydrological commissioner. Balance agricultural food security, municipal demand, and industrial development while preventing catastrophic aquifer depletion.
          </p>

          {/* Action Buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to="/simulator"
              className="px-6 py-3 rounded-xl text-sm font-bold bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 shadow-lg shadow-teal-500/25 transition-all hover:scale-105 flex items-center gap-2"
            >
              <Layers className="w-4 h-4" />
              Launch Aquifer Simulator
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/missions"
              className="px-6 py-3 rounded-xl text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 transition-all flex items-center gap-2"
            >
              <Shield className="w-4 h-4 text-cyan-400" />
              Story Missions
            </Link>

            <button
              onClick={onOpenSyllabus}
              className="px-4 py-3 rounded-xl text-sm font-semibold bg-slate-900/60 hover:bg-slate-800 text-teal-300 border border-teal-500/30 transition-all flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4 text-teal-400" />
              View AWD Syllabus Map
            </button>
          </div>

          {/* Real-World Crisis Indicators */}
          <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-3 text-left">
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 backdrop-blur-sm">
              <span className="text-[11px] text-slate-400 font-medium">Global Dependence</span>
              <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-white">2.1 Billion</div>
              <p className="text-[11px] text-slate-400 mt-0.5">People rely primarily on groundwater for drinking.</p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 backdrop-blur-sm">
              <span className="text-[11px] text-slate-400 font-medium">Agricultural Draft</span>
              <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-teal-400">85%</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Of total extracted groundwater irrigates crops.</p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 backdrop-blur-sm">
              <span className="text-[11px] text-slate-400 font-medium">Critical Basins (CGWB)</span>
              <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-rose-400">1,200+</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Over-exploited blocks mining fossil reserves.</p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 backdrop-blur-sm">
              <span className="text-[11px] text-slate-400 font-medium">Drip Saving Potential</span>
              <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-cyan-400">55%</div>
              <p className="text-[11px] text-slate-400 mt-0.5">Water saved vs conventional flood furrow irrigation.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE AQUIFER FEATURES SHOWCASE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Comprehensive Environmental Learning
          </h2>
          <p className="text-sm text-slate-400 mt-2">
            Every simulation calculation is grounded in hydrogeological physics—Darcy’s Law, unconfined specific yield, and Central Ground Water Board (CGWB) norms.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-teal-500/40 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 mb-4 group-hover:scale-110 transition-transform">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">Dynamic Aquifer Cross-Section</h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Watch real-time seasonal water tables rise during monsoon percolation and decline into deep cones of depression during agricultural pumping over-draft.
            </p>
            <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] font-mono text-teal-300">
              Formula: ΔHead = ΔStorage / (Area × Sy)
            </div>
          </div>

          {/* Card 2 */}
          <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/40 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-4 group-hover:scale-110 transition-transform">
              <CloudRain className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">Managed Aquifer Recharge (MAR)</h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Construct check dam cascades across streams, implement rooftop rainwater harvesting pits, and drill injection recharge shafts through impermeable clay aquitards.
            </p>
            <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] font-mono text-cyan-300">
              Structures: Check Dams • RWH • Recharge Shafts
            </div>
          </div>

          {/* Card 3 */}
          <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-purple-500/40 transition-all group">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 mb-4 group-hover:scale-110 transition-transform">
              <Bot className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">AquaMentor AI Learning Guide</h3>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              Get immediate diagnostic feedback on your decisions. Learn why deep pumping leaches fluoride, or how shifting from paddy to nutri-millets rescues community wells.
            </p>
            <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] font-mono text-purple-300">
              AI: Gemini Integration + Grounded Heuristic Fallback
            </div>
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE MINI-RWH CALCULATOR */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 shadow-2xl relative overflow-hidden">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex-1 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-semibold">
                <Calculator className="w-3.5 h-3.5" />
                <span>Quick Rooftop RWH Estimator</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                Calculate Rainwater Harvesting Potential
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed max-w-md">
                Try sizing your school, college, or home rooftop. See how much fresh rainwater can be saved from stormwater drain loss and returned to the water table.
              </p>

              <div className="space-y-4 pt-2">
                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-300 mb-1">
                    <span>Roof Area: <strong>{roofArea} m²</strong></span>
                    <span className="text-slate-400">({Math.round(roofArea * 10.76)} sq.ft)</span>
                  </div>
                  <input
                    type="range"
                    min="30"
                    max="1000"
                    step="10"
                    value={roofArea}
                    onChange={(e) => setRoofArea(Number(e.target.value))}
                    className="w-full accent-teal-400 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-300 mb-1">
                    <span>Annual Precipitation: <strong>{rainMm} mm</strong></span>
                    <span className="text-slate-400">({(rainMm / 10).toFixed(0)} cm/year)</span>
                  </div>
                  <input
                    type="range"
                    min="200"
                    max="2200"
                    step="50"
                    value={rainMm}
                    onChange={(e) => setRainMm(Number(e.target.value))}
                    className="w-full accent-teal-400 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Result Box */}
            <div className="w-full md:w-72 p-5 rounded-xl bg-slate-950/80 border border-teal-500/30 text-center flex flex-col justify-center">
              <span className="text-xs text-slate-400 font-medium">Annual Recharge Potential</span>
              <div className="my-2 font-mono text-3xl font-extrabold text-teal-400">
                {quickHarvestLiters.toLocaleString()}
                <span className="text-xs font-sans text-slate-400 block font-normal">Liters / Year</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-tight">
                Enough to satisfy domestic water needs of a family of 4 for <strong className="text-white">{Math.round(quickHarvestLiters / (4 * 135))} days</strong>!
              </p>
              <Link
                to="/water-audit"
                className="mt-4 px-3 py-1.5 rounded-lg text-xs font-bold bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 transition-all flex items-center justify-center gap-1.5"
              >
                Full Institutional Audit Tool
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. STORY MISSIONS BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Story-Driven Conservation Missions</h2>
            <p className="text-xs text-slate-400">Tackle real-world groundwater crises across diverse agro-climatic zones.</p>
          </div>
          <Link to="/missions" className="text-xs font-bold text-teal-400 hover:text-teal-300 flex items-center gap-1">
            View All Scenarios <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500/40 transition-all">
            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">RURAL AGRICULTURE</span>
            <h4 className="text-sm font-bold text-white mt-2">The Vanishing Wells of Sunderpur</h4>
            <p className="text-xs text-slate-400 mt-1">Halt borewell race, promote millets & check dams to restore village wells.</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/40 transition-all">
            <span className="text-[10px] font-bold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">URBAN CONGESTION</span>
            <h4 className="text-sm font-bold text-white mt-2">The Concrete Sponge of Neer City</h4>
            <p className="text-xs text-slate-400 mt-1">Transform impermeable pavement into an urban sponge city with rooftop RWH.</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-purple-500/40 transition-all">
            <span className="text-[10px] font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">INDUSTRIAL PLUME</span>
            <h4 className="text-sm font-bold text-white mt-2">The Toxic Plume of Udyog Nagar</h4>
            <p className="text-xs text-slate-400 mt-1">Mandate Zero Liquid Discharge (ZLD) effluent treatment to drop aquifer TDS.</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 transition-all">
            <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">CLIMATE EMERGENCY</span>
            <h4 className="text-sm font-bold text-white mt-2">The 1000-Day Drought of Maru Pradesh</h4>
            <p className="text-xs text-slate-400 mt-1">Survive consecutive deficit monsoon years through traditional stepwells & rationing.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
