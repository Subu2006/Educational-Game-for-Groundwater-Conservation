// client/src/pages/HydroLabPage.jsx
// Interactive Cutaway Aquifer Physics Sandbox, Groundwater Detective Lab & Real-World CGWB 2025 Explorer
import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  FlaskConical,
  Search,
  Globe,
  Droplets,
  AlertTriangle,
  CheckCircle2,
  Waves,
  MapPin,
  Info,
  Sparkles,
  BarChart3,
  Sprout,
  Compass,
  ArrowRight
} from 'lucide-react';

const LITHOLOGIES = {
  ALLUVIAL_SAND: { name: 'Alluvial Sand (Indo-Gangetic)', sy: 0.22, k: 25.0, color: '#d97706' },
  HARD_BASALT: { name: 'Fractured Basalt (Deccan)', sy: 0.04, k: 4.0, color: '#475569' },
  KARST_GRAVEL: { name: 'Coarse Gravel / Karst', sy: 0.28, k: 65.0, color: '#a16207' },
  CLAY_CAPPED: { name: 'Clay-Capped Semi-Confined', sy: 0.08, k: 0.8, color: '#78350f' }
};

const SOIL_RUNOFF_PROFILES = [
  { key: 'alluvial_sand', name: 'Alluvial Sand & Gravel', infilPct: 52, runoffPct: 32, evapPct: 16, perm: 0.82, note: 'Rapid percolation; ideal for recharge shafts.' },
  { key: 'loamy_soil', name: 'Loamy Agricultural Soil', infilPct: 42, runoffPct: 35, evapPct: 23, perm: 0.58, note: 'Balanced root-zone moisture & seepage.' },
  { key: 'coastal_sand', name: 'Coastal Alluvium (Saline)', infilPct: 48, runoffPct: 34, evapPct: 18, perm: 0.72, note: 'Requires freshwater head barrier against seawater.' },
  { key: 'hard_rock_basalt', name: 'Deccan Hard Rock (Basalt)', infilPct: 16, runoffPct: 68, evapPct: 16, perm: 0.34, note: 'Needs cascading check dams to slow runoff.' },
  { key: 'urban_concrete', name: 'Urban Impervious Concrete', infilPct: 4, runoffPct: 88, evapPct: 8, perm: 0.14, note: '86-88% flash runoff unless retrofitted with RWH!' }
];

export default function HydroLabPage({ onOpenAuth }) {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('SANDBOX'); // 'SANDBOX' | 'DETECTIVE' | 'CGWB'

  // --- Tab 1: Real-time Physics Sandbox ---
  const [lithology, setLithology] = useState('ALLUVIAL_SAND');
  const [rainfallMm, setRainfallMm] = useState(850);
  const [pumpingMcm, setPumpingMcm] = useState(125);
  const [urbanConcretePct, setUrbanConcretePct] = useState(30);
  const [rechargeShafts, setRechargeShafts] = useState(true);
  const [coastalMode, setCoastalMode] = useState(false);
  const sandboxCanvasRef = useRef(null);

  const mat = LITHOLOGIES[lithology];
  const effectiveInfil = Math.max(0.04, 0.24 * (1 - urbanConcretePct / 120));
  const naturalRecharge = 800 * (rainfallMm / 1000) * effectiveInfil;
  const artificialBoost = rechargeShafts ? 24 : 0;
  const totalRecharge = Number((naturalRecharge + artificialBoost).toFixed(1));
  const netBalance = Number((totalRecharge - pumpingMcm).toFixed(1));
  const annualHeadShiftM = Number((netBalance / (220 * mat.sy)).toFixed(2));
  const darcyFlowM3Day = Number((mat.k * 200 * (Math.abs(netBalance) / 500 + 0.004)).toFixed(0));
  const ghybenDepth = coastalMode ? Math.max(4, Number((40 * Math.max(0.2, 3 + annualHeadShiftM)).toFixed(1))) : null;

  // --- Tab 2: Groundwater Detective Lab ---
  const [cases, setCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [selectedWell, setSelectedWell] = useState(null);
  const [diagnosedSource, setDiagnosedSource] = useState('');
  const [remediation, setRemediation] = useState('');
  const [detectiveResult, setDetectiveResult] = useState(null);

  // --- Tab 3: CGWB Real Data ---
  const [cgwbData, setCgwbData] = useState(null);

  // --- Tab 4: Scientific Volumetric Mass Balance (POST /api/v1/simulation/water-balance) ---
  const [balSoil, setBalSoil] = useState('HARD_ROCK');
  const [balSlope, setBalSlope] = useState('MODERATE');
  const [balRainMm, setBalRainMm] = useState(750);
  const [balIrrig, setBalIrrig] = useState('DRIP');
  const [balCropPrimary, setBalCropPrimary] = useState('WHEAT');
  const [balHaPrimary, setBalHaPrimary] = useState(120);
  const [balCropSecondary, setBalCropSecondary] = useState('MILLETS');
  const [balHaSecondary, setBalHaSecondary] = useState(80);
  const [balCheckDams, setBalCheckDams] = useState(2);
  const [balPercTanks, setBalPercTanks] = useState(1);
  const [balFarmPonds, setBalFarmPonds] = useState(4);
  const [balRooftopRwh, setBalRooftopRwh] = useState(45);
  const [balChem, setBalChem] = useState('MODERATE');
  const [balWastewater, setBalWastewater] = useState('SOAK_PITS');
  const [balOrganic, setBalOrganic] = useState(false);
  const [balResult, setBalResult] = useState(null);
  const [balLoading, setBalLoading] = useState(false);

  useEffect(() => {
    if (activeTab !== 'BALANCE') return;
    const timer = setTimeout(() => {
      setBalLoading(true);
      api.post('/simulation/water-balance', {
        season: 'Monsoon',
        soilType: balSoil,
        slope: balSlope,
        rainfallMm: Number(balRainMm),
        irrigationMethod: balIrrig,
        crops: [
          { crop: balCropPrimary, hectares: Number(balHaPrimary) },
          { crop: balCropSecondary, hectares: Number(balHaSecondary) }
        ],
        interventions: {
          checkDamsCount: Number(balCheckDams),
          percolationTanksCount: Number(balPercTanks),
          farmPondsCount: Number(balFarmPonds),
          rooftopRWHUnits: Number(balRooftopRwh)
        },
        chemicalIntensity: balChem,
        wastewaterManagement: balWastewater,
        organicFarming: balOrganic
      })
        .then((res) => setBalResult(res))
        .catch(() => {})
        .finally(() => setBalLoading(false));
    }, 150);
    return () => clearTimeout(timer);
  }, [
    activeTab,
    balSoil,
    balSlope,
    balRainMm,
    balIrrig,
    balCropPrimary,
    balHaPrimary,
    balCropSecondary,
    balHaSecondary,
    balCheckDams,
    balPercTanks,
    balFarmPonds,
    balRooftopRwh,
    balChem,
    balWastewater,
    balOrganic
  ]);

  useEffect(() => {
    api.get('/learning/detective-cases').then((res) => {
      setCases(res.cases || []);
      if (res.cases?.[0]) {
        setSelectedCase(res.cases[0]);
        setSelectedWell(res.cases[0].wells[0]);
      }
    }).catch(() => {});

    api.get('/scenarios/cgwb-data').then((res) => {
      setCgwbData(res);
    }).catch(() => {});
  }, []);

  // 60FPS Cutaway Physics Canvas Animation
  useEffect(() => {
    if (activeTab !== 'SANDBOX') return;
    const canvas = sandboxCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let tick = 0;

    const drops = Array.from({ length: 40 }, (_, i) => ({
      x: (i * 23) % 720,
      y: (i * 17) % 300,
      speed: 1.5 + (i % 3) * 0.6
    }));

    const render = () => {
      tick += 0.04;
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      // Sky
      ctx.fillStyle = rainfallMm > 900 ? '#0b162c' : '#111827';
      ctx.fillRect(0, 0, W, 72);

      // Surface Urban Concrete vs Permeable Soil
      const urbanW = (urbanConcretePct / 100) * (W - 90);
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 62, urbanW, 10);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(urbanW, 62, W - urbanW - 80, 10);
      if (coastalMode) {
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(W - 80, 58, 80, 14);
      }

      // Compute visual water table line
      const wtOffset = Math.max(-35, Math.min(130, -annualHeadShiftM * 16));
      const wtY = Math.max(92, Math.min(248, 148 + wtOffset));

      // Vadose Zone
      ctx.fillStyle = '#291c16';
      ctx.fillRect(0, 72, W, wtY - 72);

      // Clay Cap if CLAY_CAPPED
      if (lithology === 'CLAY_CAPPED') {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(0, 102, W - 80, 14);
      }

      // Saturated Aquifer
      ctx.fillStyle = netBalance < -15 ? '#0369a1' : '#0284c7';
      ctx.fillRect(0, wtY, W, 275 - wtY);

      // Coastal Saltwater Wedge
      if (coastalMode) {
        const wedgeLen = Math.min(340, Math.max(45, (pumpingMcm / Math.max(20, totalRecharge)) * 160));
        ctx.fillStyle = 'rgba(245, 158, 11, 0.55)';
        ctx.beginPath();
        ctx.moveTo(W, 275);
        ctx.lineTo(W - wedgeLen, 275);
        ctx.lineTo(W, wtY + 8);
        ctx.closePath();
        ctx.fill();
      }

      // Cone of depression around center pumping well
      const coneDepth = Math.min(55, (pumpingMcm / 200) * 42);
      ctx.fillStyle = '#291c16';
      ctx.beginPath();
      ctx.moveTo(260, wtY);
      ctx.lineTo(310, wtY + coneDepth);
      ctx.lineTo(360, wtY);
      ctx.closePath();
      ctx.fill();

      // Phreatic Line
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 12) {
        const dist = Math.abs(x - 310);
        const dip = dist < 50 ? ((50 - dist) / 50) * coneDepth : 0;
        const y = wtY + dip + Math.sin(tick + x * 0.05) * 1.8;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Borewell & Recharge Shaft Pipes
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(307, 45, 6, wtY - 25);
      if (rechargeShafts) {
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(510, 52, 7, wtY - 40);
      }

      // Bedrock
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 275, W, 45);
      ctx.fillStyle = '#64748b';
      ctx.font = '11px monospace';
      ctx.fillText(`BEDROCK BASEMENT • Sy=${mat.sy} • K=${mat.k} m/day`, 16, 300);

      // Animated Rain & Darcy Flow Particles
      drops.forEach((d, idx) => {
        if (idx < 22) {
          d.y += d.speed * (rainfallMm / 600);
          if (d.y > 68) {
            d.y = 4;
            d.x = Math.random() * (W - 40);
          }
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - 1, d.y + 7);
          ctx.stroke();
        } else {
          d.x += Math.min(3.5, Math.max(0.3, mat.k * 0.05));
          if (d.x > W - 20) d.x = 12;
          const fy = wtY + 18 + ((idx * 19) % Math.max(20, 265 - wtY - 18));
          ctx.fillStyle = 'rgba(125, 211, 252, 0.75)';
          ctx.beginPath();
          ctx.arc(d.x, fy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [activeTab, lithology, rainfallMm, pumpingMcm, urbanConcretePct, rechargeShafts, coastalMode, annualHeadShiftM, netBalance, mat, totalRecharge]);

  const handleSolveDetective = async (e) => {
    e.preventDefault();
    if (!selectedCase || !diagnosedSource || !remediation) return;
    try {
      const res = await api.post('/learning/detective-cases/solve', {
        caseId: selectedCase.id,
        diagnosedSource,
        remediation
      });
      setDetectiveResult(res);
    } catch (err) {
      alert(err.message || 'Could not evaluate case');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5" /> Interactive Scientific Labs & Real Data
          </span>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">
            Hydro-Lab, Groundwater Detective & CGWB Atlas
          </h1>
        </div>

        <div className="flex flex-wrap bg-slate-900 p-1.5 rounded-xl border border-slate-800 text-xs font-semibold gap-1">
          <button
            onClick={() => setActiveTab('SANDBOX')}
            className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 ${
              activeTab === 'SANDBOX' ? 'bg-teal-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Waves className="w-3.5 h-3.5" /> Aquifer Physics Lab
          </button>
          <button
            onClick={() => setActiveTab('BALANCE')}
            className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 ${
              activeTab === 'BALANCE' ? 'bg-teal-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" /> Volumetric m³ & Crop Model
          </button>
          <button
            onClick={() => setActiveTab('DETECTIVE')}
            className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 ${
              activeTab === 'DETECTIVE' ? 'bg-teal-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Search className="w-3.5 h-3.5" /> Pollution Detective
          </button>
          <button
            onClick={() => setActiveTab('CGWB')}
            className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 ${
              activeTab === 'CGWB' ? 'bg-teal-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5" /> India CGWB 2025 Data
          </button>
          <Link
            to="/village-3d"
            className="px-3.5 py-2 rounded-lg flex items-center gap-1.5 bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25 font-bold"
          >
            <Compass className="w-3.5 h-3.5" /> 3D Village & Aquifer <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* TAB 1: AQUIFER PHYSICS SANDBOX */}
      {activeTab === 'SANDBOX' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-xl">
              <canvas ref={sandboxCanvasRef} width={740} height={320} className="w-full h-auto block" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400">Net Basin Balance</span>
                <p className={`text-lg font-mono font-bold mt-0.5 ${netBalance >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {netBalance >= 0 ? '+' : ''}{netBalance} MCM/yr
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400">Annual Table Shift</span>
                <p className={`text-lg font-mono font-bold mt-0.5 ${annualHeadShiftM >= 0 ? 'text-teal-300' : 'text-amber-400'}`}>
                  {annualHeadShiftM >= 0 ? '+' : ''}{annualHeadShiftM} m/yr
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400">Darcy Flow Q</span>
                <p className="text-lg font-mono font-bold text-cyan-300 mt-0.5">
                  {darcyFlowM3Day.toLocaleString()} m³/d
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400">{coastalMode ? 'Ghyben-Herzberg z' : 'Total Recharge'}</span>
                <p className="text-lg font-mono font-bold text-indigo-300 mt-0.5">
                  {coastalMode ? `${ghybenDepth} m` : `${totalRecharge} MCM`}
                </p>
              </div>
            </div>

            {/* Integrated Soil Permeability & 100mm Storm Runoff Partition */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-white">Soil Permeability &amp; 100 mm Storm Runoff Partition</h4>
                  <p className="text-[11px] text-slate-400">How different geological surfaces partition a 100 mm monsoon downpour into deep aquifer recharge vs surface flood runoff.</p>
                </div>
                <span className="text-[10px] font-mono bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded">
                  Tank Sizing Guide: {Math.round(rainfallMm * 1.2).toLocaleString()} L/100m² yield
                </span>
              </div>

              <div className="space-y-2.5">
                {SOIL_RUNOFF_PROFILES.map((sp) => (
                  <div key={sp.key} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-bold text-white">{sp.name}</span>
                      <span className="text-[11px] font-mono text-slate-400">
                        <strong className="text-teal-400">{sp.infilPct}% Infiltration</strong> •{' '}
                        <strong className="text-amber-400">{sp.runoffPct}% Runoff</strong> • Permeability {sp.perm}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-slate-800">
                      <div style={{ width: `${sp.infilPct}%` }} className="bg-teal-400 h-full transition-all duration-300" title={`Infiltration ${sp.infilPct}%`} />
                      <div style={{ width: `${sp.runoffPct}%` }} className="bg-amber-500 h-full transition-all duration-300" title={`Storm Runoff ${sp.runoffPct}%`} />
                      <div style={{ width: `${sp.evapPct}%` }} className="bg-slate-600 h-full transition-all duration-300" title={`Evapotranspiration ${sp.evapPct}%`} />
                    </div>
                    <p className="text-[11px] text-slate-400">{sp.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 text-xs">
            <h3 className="text-base font-bold text-white">Hydrogeological Controls</h3>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Geological Formation (Sy & K)</label>
              <select
                value={lithology}
                onChange={(e) => setLithology(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white"
              >
                {Object.entries(LITHOLOGIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.name} (Sy={v.sy}, K={v.k})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span>Annual Rainfall</span>
                <strong className="font-mono text-cyan-300">{rainfallMm} mm</strong>
              </div>
              <input type="range" min="200" max="2000" step="50" value={rainfallMm} onChange={(e) => setRainfallMm(Number(e.target.value))} className="w-full accent-teal-400" />
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span>Groundwater Pumping Draft</span>
                <strong className="font-mono text-rose-300">{pumpingMcm} MCM/yr</strong>
              </div>
              <input type="range" min="30" max="240" step="5" value={pumpingMcm} onChange={(e) => setPumpingMcm(Number(e.target.value))} className="w-full accent-rose-400" />
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span>Impervious Concrete Cover</span>
                <strong className="font-mono text-amber-300">{urbanConcretePct}%</strong>
              </div>
              <input type="range" min="5" max="90" step="5" value={urbanConcretePct} onChange={(e) => setUrbanConcretePct(Number(e.target.value))} className="w-full accent-amber-400" />
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800">
              <label className="flex items-center justify-between cursor-pointer p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-200">Deploy Artificial Recharge Shafts (+24 MCM)</span>
                <input type="checkbox" checked={rechargeShafts} onChange={(e) => setRechargeShafts(e.target.checked)} className="accent-teal-400" />
              </label>

              <label className="flex items-center justify-between cursor-pointer p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-200">Enable Coastal Saltwater Interface</span>
                <input type="checkbox" checked={coastalMode} onChange={(e) => setCoastalMode(e.target.checked)} className="accent-amber-400" />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GROUNDWATER DETECTIVE LAB */}
      {activeTab === 'DETECTIVE' && selectedCase && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {cases.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setSelectedCase(c);
                  setSelectedWell(c.wells[0]);
                  setDiagnosedSource('');
                  setRemediation('');
                  setDetectiveResult(null);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  selectedCase.id === c.id
                    ? 'bg-teal-500 text-slate-950 border-teal-400 font-bold'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {c.title}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Interactive Piezometer Field Map */}
            <div className="lg:col-span-2 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div>
                <h3 className="text-lg font-bold text-white">{selectedCase.title}</h3>
                <p className="text-xs text-slate-300 mt-1">{selectedCase.briefing}</p>
                <p className="text-[11px] font-mono text-cyan-300 mt-1">Hydraulic Flow: {selectedCase.flowDirection}</p>
              </div>

              <div className="relative h-64 rounded-xl bg-gradient-to-br from-slate-950 via-emerald-950/20 to-slate-950 border border-slate-800 overflow-hidden">
                {selectedCase.wells.map((w) => {
                  const highRisk = w.tdsMgL > 1000 || w.nitrateMgL > 45 || w.fluorideMgL > 1.5 || w.chlorideMgL > 250;
                  const active = selectedWell?.id === w.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSelectedWell(w)}
                      style={{ left: `${w.x}%`, top: `${w.y}%` }}
                      className={`-translate-x-1/2 -translate-y-1/2 absolute px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1 ${
                        active
                          ? 'bg-teal-500 text-slate-950 border-white scale-110 z-10'
                          : highRisk
                          ? 'bg-rose-950/90 text-rose-300 border-rose-500/60 hover:scale-105'
                          : 'bg-slate-900/90 text-cyan-300 border-cyan-500/40 hover:scale-105'
                      }`}
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{w.id}</span>
                    </button>
                  );
                })}
              </div>

              {selectedWell && (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-sm">{selectedWell.id}: {selectedWell.name}</span>
                    <span className="font-mono text-teal-300">Hydraulic Head: {selectedWell.headM} m</span>
                  </div>
                  <p className="text-slate-400">{selectedWell.observation}</p>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 font-mono">
                    <div className="p-2 rounded bg-slate-900 border border-slate-800"><span className="text-[10px] text-slate-500 block">pH</span>{selectedWell.pH}</div>
                    <div className="p-2 rounded bg-slate-900 border border-slate-800"><span className="text-[10px] text-slate-500 block">EC (uS/cm)</span>{selectedWell.ecUsCm}</div>
                    <div className="p-2 rounded bg-slate-900 border border-slate-800"><span className="text-[10px] text-slate-500 block">TDS (mg/L)</span><strong className={selectedWell.tdsMgL > 500 ? 'text-amber-300' : 'text-emerald-300'}>{selectedWell.tdsMgL}</strong></div>
                    <div className="p-2 rounded bg-slate-900 border border-slate-800"><span className="text-[10px] text-slate-500 block">NO₃⁻ (≤45)</span><strong className={selectedWell.nitrateMgL > 45 ? 'text-rose-400' : 'text-emerald-300'}>{selectedWell.nitrateMgL}</strong></div>
                    <div className="p-2 rounded bg-slate-900 border border-slate-800"><span className="text-[10px] text-slate-500 block">F⁻ (≤1.5)</span><strong className={selectedWell.fluorideMgL > 1.5 ? 'text-rose-400' : 'text-emerald-300'}>{selectedWell.fluorideMgL}</strong></div>
                    <div className="p-2 rounded bg-slate-900 border border-slate-800"><span className="text-[10px] text-slate-500 block">Cl⁻ (≤250)</span><strong className={selectedWell.chlorideMgL > 250 ? 'text-rose-400' : 'text-emerald-300'}>{selectedWell.chlorideMgL}</strong></div>
                  </div>
                </div>
              )}
            </div>

            {/* Diagnosis Submission Form */}
            <form onSubmit={handleSolveDetective} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 text-xs">
              <h4 className="text-base font-bold text-white">Submit Forensic Diagnosis</h4>

              <div className="space-y-2">
                <label className="font-semibold text-slate-300 block">1. Identify Contamination Source</label>
                {selectedCase.options.map((o) => (
                  <label key={o.id} className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer hover:border-teal-500/40">
                    <input type="radio" name="src" value={o.id} checked={diagnosedSource === o.id} onChange={(e) => setDiagnosedSource(e.target.value)} className="mt-0.5 accent-teal-400" />
                    <span className="text-slate-200">{o.label}</span>
                  </label>
                ))}
              </div>

              <div className="space-y-2">
                <label className="font-semibold text-slate-300 block">2. Propose CGWB Remediation</label>
                {selectedCase.remediationOptions.map((r) => (
                  <label key={r.id} className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer hover:border-teal-500/40">
                    <input type="radio" name="rem" value={r.id} checked={remediation === r.id} onChange={(e) => setRemediation(e.target.value)} className="mt-0.5 accent-teal-400" />
                    <span className="text-slate-200">{r.label}</span>
                  </label>
                ))}
              </div>

              <button type="submit" disabled={!diagnosedSource || !remediation} className="w-full py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold disabled:opacity-40">
                Verify Investigation (+65 XP)
              </button>

              {detectiveResult && (
                <div className={`p-3 rounded-xl border ${detectiveResult.isCorrect ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200' : 'bg-amber-950/30 border-amber-500/40 text-amber-200'}`}>
                  <p className="font-bold flex items-center gap-1.5">
                    {detectiveResult.isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                    Score: {detectiveResult.score}/100
                  </p>
                  <p className="mt-1 leading-relaxed">{detectiveResult.explanation}</p>
                </div>
              )}

              <p className="text-[10px] text-slate-500">{selectedCase.disclaimer}</p>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: INDIA CGWB 2025 REAL-WORLD ASSESSMENT */}
      {activeTab === 'CGWB' && cgwbData && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-blue-950/30 border border-blue-500/30 text-xs text-blue-200 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
            <div>
              <strong>{cgwbData.nationalSummary.reportTitle} ({cgwbData.nationalSummary.assessmentYear})</strong> — Source: {cgwbData.nationalSummary.source}. {cgwbData.nationalSummary.disclaimer}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-[11px] text-slate-400">Annual Recharge</span>
              <div className="text-2xl font-mono font-bold text-teal-400 mt-1">{cgwbData.nationalSummary.metrics.annualGroundwaterRechargeBcm} BCM</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-[11px] text-slate-400">Extractable Resource</span>
              <div className="text-2xl font-mono font-bold text-cyan-400 mt-1">{cgwbData.nationalSummary.metrics.annualExtractableResourceBcm} BCM</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-[11px] text-slate-400">Annual Extraction</span>
              <div className="text-2xl font-mono font-bold text-amber-400 mt-1">{cgwbData.nationalSummary.metrics.annualGroundwaterExtractionBcm} BCM</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-[11px] text-slate-400">National SOE</span>
              <div className="text-2xl font-mono font-bold text-white mt-1">{cgwbData.nationalSummary.metrics.nationalStageOfExtractionPct}%</div>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <span className="text-[11px] text-slate-400">Over-Exploited Units</span>
              <div className="text-2xl font-mono font-bold text-rose-400 mt-1">{cgwbData.nationalSummary.metrics.overExploitedUnits} / {cgwbData.nationalSummary.metrics.totalAssessmentUnits}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cgwbData.regionalProfiles.map((rp) => (
              <div key={rp.id} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="text-base font-bold text-white">{rp.state}</h4>
                  <span className={`px-2 py-0.5 rounded-full font-mono font-bold text-[10px] border ${
                    rp.category === 'OVER_EXPLOITED' ? 'bg-rose-500/15 text-rose-300 border-rose-500/40' :
                    rp.category === 'SEMI_CRITICAL' ? 'bg-amber-500/15 text-amber-300 border-amber-500/40' :
                    'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  }`}>
                    SOE {rp.stageOfExtractionPct}% ({rp.category})
                  </span>
                </div>
                <p className="text-cyan-300 font-medium">{rp.zone}</p>
                <p className="text-slate-400"><strong className="text-slate-200">Driver:</strong> {rp.dominantDriver}</p>
                <p className="text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-slate-800 leading-relaxed">{rp.keyLesson}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: SCIENTIFIC VOLUMETRIC WATER BALANCE & CROP DRAFT ENGINE */}
      {activeTab === 'BALANCE' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 text-xs">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sprout className="w-4 h-4 text-emerald-400" /> Watershed & Crop Parameters
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Soil Matrix</label>
                <select value={balSoil} onChange={(e) => setBalSoil(e.target.value)} className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white">
                  <option value="SANDY_LOAM">Sandy Loam (High Infil)</option>
                  <option value="ALLUVIAL">Alluvial Soil</option>
                  <option value="HARD_ROCK">Hard Rock / Basalt</option>
                  <option value="BLACK_COTTON">Black Cotton / Vertisol</option>
                  <option value="CLAYEY">Heavy Clay (High Runoff)</option>
                </select>
              </div>
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Catchment Slope</label>
                <select value={balSlope} onChange={(e) => setBalSlope(e.target.value)} className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white">
                  <option value="FLAT">Flat (&lt; 2%)</option>
                  <option value="MODERATE">Moderate (2-8%)</option>
                  <option value="STEEP">Steep (&gt; 8%)</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-slate-300">Seasonal Rainfall</span>
                <span className="font-mono text-sky-400">{balRainMm} mm</span>
              </div>
              <input type="range" min="150" max="1800" step="25" value={balRainMm} onChange={(e) => setBalRainMm(Number(e.target.value))} className="w-full accent-sky-400" />
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">Irrigation Method</label>
              <div className="grid grid-cols-3 gap-1.5">
                {['FLOOD', 'SPRINKLER', 'DRIP'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setBalIrrig(m)}
                    className={`py-2 rounded-lg border font-bold ${
                      balIrrig === m ? 'bg-teal-500 text-slate-950 border-teal-400' : 'bg-slate-950 text-slate-300 border-slate-800'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-slate-400 block mb-1">Crop 1 ({balHaPrimary} ha)</label>
                <select value={balCropPrimary} onChange={(e) => setBalCropPrimary(e.target.value)} className="w-full px-2 py-1.5 bg-slate-950 border border-slate-800 rounded text-white">
                  <option value="SUGARCANE">Sugarcane (18k m³/ha)</option>
                  <option value="PADDY">Paddy Rice (12k m³/ha)</option>
                  <option value="WHEAT">Wheat (4.5k m³/ha)</option>
                  <option value="VEGETABLES">Vegetables (3.8k m³/ha)</option>
                  <option value="PULSES">Pulses (2.2k m³/ha)</option>
                  <option value="MILLETS">Millets (1.8k m³/ha)</option>
                </select>
                <input type="range" min="0" max="250" step="10" value={balHaPrimary} onChange={(e) => setBalHaPrimary(Number(e.target.value))} className="w-full mt-1 accent-amber-400" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Crop 2 ({balHaSecondary} ha)</label>
                <select value={balCropSecondary} onChange={(e) => setBalCropSecondary(e.target.value)} className="w-full px-2 py-1.5 bg-slate-950 border border-slate-800 rounded text-white">
                  <option value="MILLETS">Millets (1.8k m³/ha)</option>
                  <option value="PULSES">Pulses (2.2k m³/ha)</option>
                  <option value="WHEAT">Wheat (4.5k m³/ha)</option>
                  <option value="VEGETABLES">Vegetables (3.8k m³/ha)</option>
                  <option value="PADDY">Paddy Rice (12k m³/ha)</option>
                  <option value="SUGARCANE">Sugarcane (18k m³/ha)</option>
                </select>
                <input type="range" min="0" max="250" step="10" value={balHaSecondary} onChange={(e) => setBalHaSecondary(Number(e.target.value))} className="w-full mt-1 accent-emerald-400" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
              <div>
                <label className="text-slate-400 block">Check Dams: <strong className="text-teal-300">{balCheckDams}</strong></label>
                <input type="range" min="0" max="10" value={balCheckDams} onChange={(e) => setBalCheckDams(Number(e.target.value))} className="w-full accent-teal-400" />
              </div>
              <div>
                <label className="text-slate-400 block">Perc. Tanks: <strong className="text-teal-300">{balPercTanks}</strong></label>
                <input type="range" min="0" max="6" value={balPercTanks} onChange={(e) => setBalPercTanks(Number(e.target.value))} className="w-full accent-teal-400" />
              </div>
              <div>
                <label className="text-slate-400 block">Farm Ponds: <strong className="text-cyan-300">{balFarmPonds}</strong></label>
                <input type="range" min="0" max="15" value={balFarmPonds} onChange={(e) => setBalFarmPonds(Number(e.target.value))} className="w-full accent-cyan-400" />
              </div>
              <div>
                <label className="text-slate-400 block">Rooftop RWH: <strong className="text-cyan-300">{balRooftopRwh}</strong></label>
                <input type="range" min="0" max="200" step="5" value={balRooftopRwh} onChange={(e) => setBalRooftopRwh(Number(e.target.value))} className="w-full accent-cyan-400" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
              <div>
                <label className="text-slate-400 block mb-1">Chemical Runoff</label>
                <select value={balChem} onChange={(e) => setBalChem(e.target.value)} className="w-full px-2 py-1.5 bg-slate-950 border border-slate-800 rounded text-white">
                  <option value="LOW">Low Fertilizers</option>
                  <option value="MODERATE">Moderate</option>
                  <option value="HIGH">High Synthetic Load</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Sewage / Greywater</label>
                <select value={balWastewater} onChange={(e) => setBalWastewater(e.target.value)} className="w-full px-2 py-1.5 bg-slate-950 border border-slate-800 rounded text-white">
                  <option value="UNTREATED">Untreated Drain</option>
                  <option value="PARTIAL">Partial Settling</option>
                  <option value="SOAK_PITS">Village Soak Pits</option>
                  <option value="TREATMENT">DEWATS Bio-Treatment</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-slate-300 cursor-pointer pt-1">
              <input type="checkbox" checked={balOrganic} onChange={(e) => setBalOrganic(e.target.checked)} className="accent-emerald-400" />
              <span>Adopt Zero-Budget Natural / Organic Farming (+WQI)</span>
            </label>
          </div>

          <div className="lg:col-span-2 space-y-4">
            {balResult ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-slate-400">Aquifer Storage</span>
                    <div className="text-2xl font-mono font-bold text-teal-400 mt-1">{balResult.aquiferState.storagePercentage}%</div>
                    <span className="text-[10px] text-slate-400">{Math.round(balResult.aquiferState.finalStorageM3).toLocaleString()} m³</span>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-slate-400">Total Recharge</span>
                    <div className="text-2xl font-mono font-bold text-sky-400 mt-1">{Math.round(balResult.recharge.totalRechargeM3).toLocaleString()} m³</div>
                    <span className="text-[10px] text-emerald-300">Artificial: +{Math.round(balResult.recharge.artificialRechargeM3).toLocaleString()} m³</span>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-slate-400">Total Extraction</span>
                    <div className="text-2xl font-mono font-bold text-amber-400 mt-1">{Math.round(balResult.extraction.totalExtractionM3).toLocaleString()} m³</div>
                    <span className="text-[10px] text-teal-300">Saved: {Math.round(balResult.extraction.waterSavingsM3).toLocaleString()} m³</span>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-slate-400">5-Pillar Sustainability</span>
                    <div className="text-2xl font-mono font-bold text-emerald-400 mt-1">{balResult.sustainability.totalScore}/100</div>
                    <span className="text-[10px] text-slate-300">SOE {balResult.aquiferState.stageOfExtractionPct}% ({balResult.aquiferState.cgwbCategory})</span>
                  </div>
                </div>

                {/* Rainfall Mass Conservation Breakdown */}
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-white text-sm">Rainfall Mass Conservation ({Math.round(balResult.rainfall.totalVolumeM3).toLocaleString()} m³ over 5 km²)</h4>
                    <span className="text-[11px] text-cyan-300">{balResult.rainfall.soilName} {balLoading ? '(Updating...)' : ''}</span>
                  </div>
                  <div className="h-4 rounded-full overflow-hidden flex bg-slate-950 border border-slate-800">
                    <div style={{ width: `${balResult.rainfall.runoffCoeff * 100}%` }} className="bg-sky-500" title="Runoff" />
                    <div style={{ width: `${balResult.rainfall.infiltrationCoeff * 100}%` }} className="bg-emerald-500" title="Infiltration" />
                    <div style={{ width: `${balResult.rainfall.evaporationCoeff * 100}%` }} className="bg-amber-500" title="Evaporation" />
                  </div>
                  <div className="flex flex-wrap gap-4 text-[11px] text-slate-300">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Runoff: {(balResult.rainfall.runoffCoeff * 100).toFixed(1)}% ({Math.round(balResult.rainfall.runoffVolumeM3).toLocaleString()} m³)</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Infiltration: {(balResult.rainfall.infiltrationCoeff * 100).toFixed(1)}% ({Math.round(balResult.rainfall.infiltrationVolumeM3).toLocaleString()} m³)</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Evaporation: {(balResult.rainfall.evaporationCoeff * 100).toFixed(1)}% ({Math.round(balResult.rainfall.evaporativeLossesM3).toLocaleString()} m³)</span>
                  </div>
                </div>

                {/* Crop Draft & 5-Pillar Breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                    <h4 className="font-bold text-white text-sm">Crop-Wise Volumetric Demand</h4>
                    <p className="text-slate-400">Active Method: <strong className="text-teal-300">{balResult.extraction.irrigationMethod}</strong></p>
                    {balResult.extraction.cropBreakdown.map((c, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-white">{c.crop}</div>
                          <div className="text-slate-400">{c.hectares} ha • Baseline {Math.round(c.baselineDemandM3).toLocaleString()} m³</div>
                        </div>
                        <div className="font-mono font-bold text-amber-300">{Math.round(c.actualExtractionM3).toLocaleString()} m³</div>
                      </div>
                    ))}
                    <div className="pt-1 text-slate-400 flex justify-between">
                      <span>Water Quality Index (WQI)</span>
                      <strong className="text-cyan-300 font-mono">{balResult.waterQuality.initialWQI} -&gt; {balResult.waterQuality.finalWQI}/100</strong>
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2.5">
                    <h4 className="font-bold text-white text-sm">5-Pillar Score & Observations</h4>
                    <div className="grid grid-cols-5 gap-1.5 text-center">
                      {[
                        ['Aquifer', balResult.sustainability.breakdown.pAquifer, 30],
                        ['Balance', balResult.sustainability.breakdown.pBalance, 25],
                        ['Irrig', balResult.sustainability.breakdown.pIrrig, 20],
                        ['RWH', balResult.sustainability.breakdown.pCons, 15],
                        ['WQI', balResult.sustainability.breakdown.pWqi, 10]
                      ].map(([lbl, val, max]) => (
                        <div key={lbl} className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                          <div className="text-[10px] text-slate-400">{lbl}</div>
                          <div className="font-mono font-bold text-teal-300">{val}/{max}</div>
                        </div>
                      ))}
                    </div>
                    <ul className="space-y-1.5 pt-1 text-slate-300">
                      {balResult.observations.map((obs, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
                          <span>{obs}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-[10px] text-slate-500 pt-1">{balResult.disclaimer}</p>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center text-sm text-slate-400">
                Calculating volumetric water balance from backend hydrology engine...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
