// client/src/pages/GameSimulator.jsx
// Main Groundwater Conservation Simulation Game Screen (Phaser 2.5D + Future Vision + Socratic Hints)
import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { createGuestState, executeGuestTurn } from '../utils/localSimulation';
import PhaserWatershedGame from '../components/PhaserWatershedGame';
import FutureVisionModal from '../components/FutureVisionModal';
import CGWBStatusBadge from '../components/CGWBStatusBadge';
import PolicyCard from '../components/PolicyCard';
import MetricCard from '../components/MetricCard';
import {
  Layers,
  Play,
  RotateCcw,
  Download,
  AlertTriangle,
  Sparkles,
  FileText,
  Smile,
  Wheat,
  Bot,
  FastForward,
  Lightbulb,
  MessageCircle,
  Trophy,
  Volume2,
  VolumeX,
  Droplets,
  Activity,
  Printer
} from 'lucide-react';
import { playDropChime, playVictoryFanfare, playAlertTone } from '../utils/soundFx';

export default function GameSimulator({ onOpenAuth }) {
  const { isAuthenticated, refreshUser } = useAuth();
  const [searchParams] = useSearchParams();
  const scenarioParam = searchParams.get('scenario');

  const [policies, setPolicies] = useState([]);
  const [gameState, setGameState] = useState(null);
  const [selectedPolicies, setSelectedPolicies] = useState([]);
  const [activeTab, setActiveTab] = useState('ALL');
  const [selectedZone, setSelectedZone] = useState(null);

  const [loading, setLoading] = useState(true);
  const [turnExecuting, setTurnExecuting] = useState(false);
  const [error, setError] = useState('');
  const [turnNarrativeModal, setTurnNarrativeModal] = useState(null);

  // Socratic Hint state
  const [hintLevel, setHintLevel] = useState(0);
  const [hintData, setHintData] = useState(null);

  // Future Vision Modal state
  const [futureOpen, setFutureOpen] = useState(false);
  const [futureLoading, setFutureLoading] = useState(false);
  const [futureData, setFutureData] = useState(null);

  // Easter egg & Sound FX state
  const [toastMsg, setToastMsg] = useState('');
  const [soundOn, setSoundOn] = useState(true);
  const [replayMeta, setReplayMeta] = useState(null);

  useEffect(() => {
    async function initGame() {
      setLoading(true);
      setError('');
      setHintLevel(0);
      setHintData(null);
      try {
        const policiesRes = await api.get('/simulation/policies');
        const loadedPolicies = policiesRes.policies || [];
        setPolicies(loadedPolicies);

        if (isAuthenticated) {
          // Try resuming active session for this scenario (if not requesting ?fresh=1)
          const activeRes = await api
            .get(`/simulation/active${scenarioParam ? `?scenarioId=${encodeURIComponent(scenarioParam)}` : ''}`)
            .catch(() => null);

          if (activeRes?.state && !searchParams.get('fresh')) {
            setGameState(activeRes.state);
          } else {
            const sessionRes = await api.post('/simulation/start', {
              mode: scenarioParam ? 'SCENARIO' : 'SANDBOX',
              scenarioId: scenarioParam || null
            });
            setGameState(sessionRes.state);
          }
        } else {
          // Fetch prebuilt OR custom scenario metadata so guest sandbox starts with exact specs!
          let scenarioObj = null;
          if (scenarioParam) {
            const preRes = await api.get(`/scenarios/prebuilt/${encodeURIComponent(scenarioParam)}`).catch(() => null);
            if (preRes?.scenario) {
              scenarioObj = preRes.scenario;
            } else {
              const customRes = await api.get(`/scenarios/custom/${encodeURIComponent(scenarioParam)}`).catch(() => null);
              if (customRes?.scenario) {
                const c = customRes.scenario;
                scenarioObj = {
                  id: c.slug || c._id,
                  title: c.title,
                  regionName: c.regionType,
                  aquiferType: c.aquiferType || 'UNCONFINED',
                  initialWaterTable: c.initialWaterTableMbgl || 24,
                  initialTds: c.initialTds || 480,
                  initialBudget: c.initialBudget || 60000,
                  specificYield: c.specificYield || 0.12,
                  targetTurns: c.targetTurns || 12,
                  isCoastal: c.regionType === 'COASTAL_AQUIFER',
                  droughtMode: c.regionType === 'ARID_DESERT'
                };
              }
            }
          }
          setGameState(createGuestState(scenarioObj));
        }
      } catch (err) {
        console.error('Failed to initialize game:', err);
        setError(err.message || 'Failed to start game simulation.');
      } finally {
        setLoading(false);
      }
    }

    initGame();
  }, [isAuthenticated, scenarioParam]);

  const handleTogglePolicy = (policyId) => {
    if (selectedPolicies.includes(policyId)) {
      setSelectedPolicies(selectedPolicies.filter((id) => id !== policyId));
    } else {
      setSelectedPolicies([...selectedPolicies, policyId]);
    }
  };

  const selectedCost = selectedPolicies.reduce((sum, id) => {
    const p = policies.find((item) => item.id === id);
    return sum + (p?.cost || 0);
  }, 0);

  const handleAdvanceTurn = async () => {
    if (!gameState || gameState.status !== 'IN_PROGRESS') return;
    setTurnExecuting(true);
    setError('');

    try {
      if (isAuthenticated && gameState.id !== 'guest-session') {
        const turnRes = await api.post('/simulation/turn', {
          sessionId: gameState.id,
          selectedPolicies,
          expectedVersion: gameState.version
        });
        setGameState(turnRes.state);
        setReplayMeta(turnRes.replayCompression || null);
        const latestLog = turnRes.state.turnLogs[turnRes.state.turnLogs.length - 1];
        setTurnNarrativeModal(latestLog);
        if (turnRes.state.status === 'WON') {
          playVictoryFanfare(soundOn);
          confetti({ particleCount: 140, spread: 85, origin: { y: 0.6 } });
          refreshUser();
        } else if (turnRes.state.waterTableAlarm) {
          playAlertTone(soundOn);
        } else {
          playDropChime(soundOn);
        }
      } else {
        const updated = executeGuestTurn(gameState, selectedPolicies, policies);
        setGameState(updated);
        setReplayMeta(null);
        setTurnNarrativeModal(updated.turnLogs[updated.turnLogs.length - 1]);
        if (updated.status === 'WON') {
          playVictoryFanfare(soundOn);
          confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
        } else {
          playDropChime(soundOn);
        }
      }
      setSelectedPolicies([]);
      setHintData(null);
      setHintLevel(0);
    } catch (err) {
      setError(err.message || 'Error executing simulation turn.');
    } finally {
      setTurnExecuting(false);
    }
  };

  const handleRestart = async () => {
    setSelectedPolicies([]);
    setTurnNarrativeModal(null);
    setHintData(null);
    setHintLevel(0);
    if (isAuthenticated) {
      const sessionRes = await api.post('/simulation/start', {
        mode: scenarioParam ? 'SCENARIO' : 'SANDBOX',
        scenarioId: scenarioParam || null
      });
      setGameState(sessionRes.state);
    } else {
      let scenarioObj = null;
      if (scenarioParam) {
        const preRes = await api.get(`/scenarios/prebuilt/${encodeURIComponent(scenarioParam)}`).catch(() => null);
        if (preRes?.scenario) {
          scenarioObj = preRes.scenario;
        } else {
          const customRes = await api.get(`/scenarios/custom/${encodeURIComponent(scenarioParam)}`).catch(() => null);
          if (customRes?.scenario) {
            const c = customRes.scenario;
            scenarioObj = {
              id: c.slug || c._id,
              title: c.title,
              regionName: c.regionType,
              aquiferType: c.aquiferType || 'UNCONFINED',
              initialWaterTable: c.initialWaterTableMbgl || 24,
              initialTds: c.initialTds || 480,
              initialBudget: c.initialBudget || 60000,
              specificYield: c.specificYield || 0.12,
              targetTurns: c.targetTurns || 12,
              isCoastal: c.regionType === 'COASTAL_AQUIFER',
              droughtMode: c.regionType === 'ARID_DESERT'
            };
          }
        }
      }
      setGameState(createGuestState(scenarioObj));
    }
  };

  const handleRequestHint = async () => {
    const nextLvl = hintLevel >= 3 ? 1 : hintLevel + 1;
    setHintLevel(nextLvl);
    try {
      const res = await api.post('/ai-advisor/hint', {
        state: gameState,
        hintLevel: nextLvl
      });
      setHintData(res);
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenFutureVision = async () => {
    setFutureOpen(true);
    setFutureLoading(true);
    try {
      const res = await api.post('/simulation/future-vision', { state: gameState });
      setFutureData(res);
    } catch (err) {
      console.error('Future vision error:', err);
    } finally {
      setFutureLoading(false);
    }
  };

  const handleEasterEgg = async (cardCode) => {
    setToastMsg('Discovered the forgotten Baoli Stepwell! Unlocked Heritage Knowledge Card (+20 XP).');
    setTimeout(() => setToastMsg(''), 5000);
    if (isAuthenticated) {
      await api.post('/learning/knowledge-cards/unlock', { cardCode, sourceType: 'EASTER_EGG' }).catch(() => {});
    }
  };

  const handleDownloadGzip = async () => {
    if (!gameState?.id || gameState.id === 'guest-session') {
      onOpenAuth();
      return;
    }
    await api.downloadGzipReport(gameState.id).catch((e) => alert(e.message));
  };

  const handleDownloadCsv = async () => {
    if (!gameState?.id || gameState.id === 'guest-session') {
      onOpenAuth();
      return;
    }
    await api.downloadCsvReport(gameState.id).catch((e) => alert(e.message));
  };

  const handleDownloadHtmlReport = async () => {
    if (!gameState?.id || gameState.id === 'guest-session') {
      onOpenAuth();
      return;
    }
    await api.downloadSessionHtmlReport(gameState.id).catch((e) => alert(e.message));
  };

  const filteredPolicies = policies.filter((p) => (activeTab === 'ALL' ? true : p.category === activeTab));

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-400 font-medium">Booting Phaser 2.5D Watershed & Piezometers...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top HUD */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-400">
                Turn {gameState?.turn} of {gameState?.maxTurns}
              </span>
              <span className="text-xs text-slate-500">•</span>
              <span className="text-xs font-semibold text-slate-200">
                {gameState?.seasonLabel || gameState?.season}
              </span>
            </div>
            <div className="w-40 sm:w-52 h-2 bg-slate-800 rounded-full mt-1.5 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-teal-500 to-cyan-400 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, ((gameState?.turn || 1) / (gameState?.maxTurns || 12)) * 100)}%` }}
              />
            </div>
          </div>

          <CGWBStatusBadge stageOfExtraction={gameState?.stageOfExtraction || 85} />
        </div>

        <div className="flex items-center gap-4 sm:gap-6">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block">Budget</span>
            <span className="font-mono text-lg sm:text-xl font-bold text-amber-400">
              ${(gameState?.budget || 0).toLocaleString()}
            </span>
          </div>

          <div className="h-8 w-px bg-slate-800" />

          <div className="text-right">
            <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block">Sustainability</span>
            <span className="font-mono text-lg sm:text-xl font-bold text-teal-300">
              {gameState?.sustainabilityScore?.toFixed(1)} / 100
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleOpenFutureVision}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 transition-colors"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>Future Vision</span>
          </button>

          <button
            onClick={handleDownloadGzip}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
            title="Download Gzip-compressed audit log (Unit I Streams & Zlib)"
          >
            <Download className="w-3.5 h-3.5 text-teal-400" />
            <span className="hidden sm:inline">.json.gz</span>
          </button>

          <button
            onClick={handleDownloadCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors hidden md:flex"
          >
            <FileText className="w-3.5 h-3.5 text-cyan-400" />
            <span>CSV</span>
          </button>

          <button
            onClick={handleDownloadHtmlReport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
            title="Download Printable A4 Hydrological Report (.html)"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">A4 Report</span>
          </button>

          <Link
            to="/drop-by-drop"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 transition-colors"
            title="Switch to Drop-by-Drop Soil Carver Physics Game"
          >
            <Droplets className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Drop-by-Drop</span>
          </Link>

          <button
            type="button"
            onClick={() => setSoundOn((prev) => !prev)}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            title={soundOn ? 'Mute Web Audio FX' : 'Enable Web Audio FX'}
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-teal-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>

          <button
            onClick={handleRestart}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            title="Start Fresh Session"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mentor Character Briefing & Toast */}
      {gameState?.mentorCharacter && (
        <div className="p-4 rounded-xl bg-slate-900/90 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300 flex-shrink-0">
              <MessageCircle className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-cyan-300">
                {gameState.mentorCharacter.name} ({gameState.mentorCharacter.role}):
              </span>
              <p className="text-slate-200 mt-0.5 italic">"{gameState.mentorCharacter.quote}"</p>
            </div>
          </div>
          <button
            onClick={handleRequestHint}
            className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-semibold flex items-center gap-1.5 flex-shrink-0"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            {hintLevel === 0 ? 'Need a Hint? (Level 1)' : `Next Hint (Level ${hintLevel >= 3 ? 1 : hintLevel + 1})`}
          </button>
        </div>
      )}

      {hintData && (
        <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/40 text-xs text-amber-200 space-y-1">
          <strong className="text-amber-300 flex items-center gap-1.5">
            <Lightbulb className="w-4 h-4" /> {hintData.title}
          </strong>
          <p>{hintData.hint}</p>
        </div>
      )}

      {toastMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          <span>{toastMsg}</span>
        </div>
      )}

      {!isAuthenticated && (
        <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-between text-xs text-teal-300">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-400 flex-shrink-0" />
            <span>Playing Guest Sandbox mode with full physics. Sign in to persist sessions, earn badges, and unlock Hydro-Journal cards!</span>
          </div>
          <button onClick={onOpenAuth} className="px-3 py-1 rounded-lg bg-teal-500 text-slate-950 font-bold hover:bg-teal-400 flex-shrink-0">
            Sign In
          </button>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2 text-rose-300 text-xs">
          <AlertTriangle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Phaser 2.5D Surface + Subsurface X-Ray Interactive Canvas */}
      <PhaserWatershedGame
        state={gameState}
        selectedZone={selectedZone}
        onSelectZone={(z) => setSelectedZone(z)}
        onFilterCategory={(cat) => setActiveTab(cat)}
        onEasterEggFound={handleEasterEgg}
      />

      {/* Metric Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MetricCard
          label="Water Table Depth"
          value={gameState?.currentWaterTable?.toFixed(1)}
          unit="mbgl"
          color={gameState?.currentWaterTable > 35 ? 'rose' : 'teal'}
          subtext={gameState?.currentWaterTable > 35 ? 'Dug wells drying up!' : 'Safe shallow equilibrium'}
          alert={gameState?.currentWaterTable > 35}
        />
        <MetricCard
          label="Citizen Happiness"
          value={gameState?.citizenHappiness?.toFixed(0)}
          unit="%"
          icon={Smile}
          color="cyan"
          subtext="Domestic supply satisfaction"
        />
        <MetricCard
          label="Food Security Index"
          value={gameState?.foodSecurityIndex?.toFixed(0)}
          unit="%"
          icon={Wheat}
          color="emerald"
          subtext="Agricultural yield capacity"
        />
        <MetricCard
          label="Water Quality (TDS)"
          value={Math.round(gameState?.waterQualityTds || 400)}
          unit="mg/L"
          color={gameState?.waterQualityTds > 600 ? 'amber' : 'purple'}
          subtext={
            gameState?.aquiferParams?.isCoastal
              ? `Coastal Saline Wedge: ${gameState?.saltwaterWedgeKm || 0} km`
              : gameState?.waterQualityTds > 600
              ? 'Elevated dissolved minerals'
              : 'Fresh potable quality'
          }
        />
      </div>

      {/* Live Seasonal Hydrograph & Water Balance Strip */}
      {gameState && (
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 grid grid-cols-1 lg:grid-cols-3 gap-4 items-center text-xs">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-cyan-300 font-bold uppercase tracking-wider text-[11px]">
              <Activity className="w-4 h-4" /> Seasonal Hydrograph &amp; Water Balance
            </div>
            <div className="flex items-center justify-between bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              <span className="text-slate-400">Annual Extraction:</span>
              <strong className="font-mono text-rose-400">{gameState.annualExtraction?.toFixed?.(1) ?? gameState.annualExtraction} MCM</strong>
            </div>
            <div className="flex items-center justify-between bg-slate-950 p-2.5 rounded-xl border border-slate-800">
              <span className="text-slate-400">Annual Recharge:</span>
              <strong className="font-mono text-teal-400">{gameState.annualRecharge?.toFixed?.(1) ?? gameState.annualRecharge} MCM</strong>
            </div>
            {replayMeta && (
              <div className="text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
                Zlib Snapshot Synced: {replayMeta.compressedBytes} B ({replayMeta.compressionRatioPct}% saved)
              </div>
            )}
          </div>

          <div className="lg:col-span-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div className="flex items-center justify-between mb-1.5 text-[11px] text-slate-400">
              <span>Turn-by-Turn Water Table Trajectory (mbgl — lower/higher line = healthier aquifer)</span>
              <span className="font-mono text-teal-300">{gameState.turnLogs?.length || 1} seasons logged</span>
            </div>
            <svg viewBox="0 0 420 74" className="w-full h-16 overflow-visible">
              <line x1="8" y1="64" x2="412" y2="64" stroke="#1e293b" strokeWidth="1" />
              <line x1="8" y1="10" x2="412" y2="10" stroke="#1e293b" strokeWidth="1" strokeDasharray="3 3" />
              {(() => {
                const logs = gameState.turnLogs?.length ? gameState.turnLogs : [{ turn: 1, waterTable: gameState.currentWaterTable || 22, soe: gameState.stageOfExtraction || 95 }];
                const pts = logs.map((l, idx) => {
                  const x = logs.length === 1 ? 210 : 14 + (idx / (logs.length - 1)) * 392;
                  const depth = Math.max(4, Math.min(46, Number(l.waterTable ?? 22)));
                  const y = 10 + ((depth - 4) / 42) * 52;
                  return { x, y, depth, turn: l.turn || idx + 1 };
                });
                const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
                return (
                  <g>
                    {pts.length > 1 && <polyline fill="none" stroke="#2dd4bf" strokeWidth="2.5" points={poly} />}
                    {pts.map((p, i) => (
                      <g key={i}>
                        <circle cx={p.x} cy={p.y} r="3.5" fill={p.depth > 35 ? '#fb7185' : '#38bdf8'} />
                        <text x={p.x} y={Math.max(9, p.y - 6)} textAnchor="middle" fill="#94a3b8" fontSize="8">
                          {Number(p.depth).toFixed(1)}m
                        </text>
                      </g>
                    ))}
                  </g>
                );
              })()}
            </svg>
          </div>
        </div>
      )}

      {/* Policy Selection Console */}
      <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-teal-400" />
              Conservation Policy & Infrastructure Console
            </h3>
            <p className="text-xs text-slate-400">
              Click zones on the Phaser map above or select sector interventions below, then advance the hydrological season.
            </p>
          </div>

          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold overflow-x-auto">
            {['ALL', 'AGRICULTURE', 'DOMESTIC', 'INDUSTRIAL', 'RECHARGE'].map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveTab(cat)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                  activeTab === cat ? 'bg-teal-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {cat.charAt(0) + cat.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPolicies.map((policy) => {
            const isSelected = selectedPolicies.includes(policy.id);
            const isAlreadyEnacted = gameState?.enactedPolicies?.includes(policy.id);
            const canAfford = (gameState?.budget || 0) >= selectedCost + (isSelected ? 0 : policy.cost);
            return (
              <PolicyCard
                key={policy.id}
                policy={policy}
                isSelected={isSelected}
                isAlreadyEnacted={isAlreadyEnacted}
                onToggle={handleTogglePolicy}
                canAfford={canAfford}
              />
            );
          })}
        </div>

        <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span>Selected: <strong>{selectedPolicies.length} policies</strong></span>
            <span>•</span>
            <span>Investment: <strong className="text-amber-400">${selectedCost.toLocaleString()}</strong></span>
            {!hintData && (
              <button type="button" onClick={handleRequestHint} className="ml-2 text-amber-300 underline hover:text-amber-200">
                Get Socratic Hint
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <Link
              to="/ai-advisor"
              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-purple-300 border border-purple-500/30 flex items-center gap-1.5"
            >
              <Bot className="w-4 h-4 text-purple-400" />
              AquaMentor AI
            </Link>

            <button
              onClick={handleAdvanceTurn}
              disabled={turnExecuting || gameState?.status !== 'IN_PROGRESS'}
              className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 shadow-lg shadow-teal-500/25 transition-all hover:scale-105 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              {turnExecuting ? 'Simulating...' : gameState?.status === 'IN_PROGRESS' ? 'Advance Season' : `Ended: ${gameState?.status}`}
            </button>
          </div>
        </div>
      </div>

      {/* Turn Result Modal */}
      {turnNarrativeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-2.5 text-teal-400">
              <div className="flex items-center gap-2.5">
                {gameState?.status === 'WON' ? <Trophy className="w-6 h-6 text-amber-400" /> : <Sparkles className="w-5 h-5" />}
                <h3 className="text-lg font-bold text-white">
                  {gameState?.status === 'WON'
                    ? `Campaign Complete: ${gameState?.endingTier?.replace(/_/g, ' ') || 'VICTORY'}`
                    : `Season Report • Turn ${turnNarrativeModal.turn}`}
                </h3>
              </div>
              {gameState?.status === 'WON' && gameState?.stars !== undefined && (
                <span className="text-amber-400 text-lg tracking-widest">
                  {'★'.repeat(gameState.stars) + '☆'.repeat(Math.max(0, 3 - gameState.stars))}
                </span>
              )}
            </div>

            <p className="text-sm text-slate-200 leading-relaxed bg-slate-950 p-4 rounded-xl border border-slate-800">
              {turnNarrativeModal.message}
            </p>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-400">Water Table:</span>
                <p className="text-base font-bold text-teal-300 font-mono mt-0.5">{turnNarrativeModal.waterTable?.toFixed(1)} mbgl</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-400">SOE:</span>
                <p className="text-base font-bold text-cyan-300 font-mono mt-0.5">{turnNarrativeModal.soe || gameState?.stageOfExtraction}%</p>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-400">Score:</span>
                <p className="text-base font-bold text-amber-400 font-mono mt-0.5">{gameState?.sustainabilityScore}</p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setTurnNarrativeModal(null)}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-teal-500 hover:bg-teal-400 text-slate-950"
              >
                {gameState?.status === 'IN_PROGRESS' ? `Continue to Turn ${gameState?.turn}` : 'Review Watershed'}
              </button>
              {gameState?.status !== 'IN_PROGRESS' && (
                <button
                  onClick={handleRestart}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-white"
                >
                  Replay
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Future Vision Modal */}
      <FutureVisionModal
        isOpen={futureOpen}
        onClose={() => setFutureOpen(false)}
        data={futureData}
        loading={futureLoading}
      />
    </div>
  );
}
