// client/src/pages/GameSimulator.jsx
// Main Groundwater Conservation Simulation Game Screen
import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AquiferVisualizer from '../components/AquiferVisualizer';
import CGWBStatusBadge from '../components/CGWBStatusBadge';
import PolicyCard from '../components/PolicyCard';
import MetricCard from '../components/MetricCard';
import {
  Layers,
  Play,
  RotateCcw,
  Download,
  AlertTriangle,
  Award,
  Sparkles,
  CheckCircle2,
  HelpCircle,
  FileText,
  DollarSign,
  TrendingDown,
  TrendingUp,
  Smile,
  Wheat,
  Bot
} from 'lucide-react';

export default function GameSimulator({ onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();
  const [searchParams] = useSearchParams();
  const scenarioParam = searchParams.get('scenario');

  // Game & Policy States
  const [policies, setPolicies] = useState([]);
  const [gameState, setGameState] = useState(null);
  const [selectedPolicies, setSelectedPolicies] = useState([]);
  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'AGRICULTURE' | 'DOMESTIC' | 'INDUSTRIAL' | 'RECHARGE'

  const [loading, setLoading] = useState(true);
  const [turnExecuting, setTurnExecuting] = useState(false);
  const [error, setError] = useState('');
  const [turnNarrativeModal, setTurnNarrativeModal] = useState(null);

  // Load available policies and initialize/resume session
  useEffect(() => {
    async function initGame() {
      setLoading(true);
      setError('');
      try {
        // 1. Fetch policy catalog
        const policiesRes = await api.get('/simulation/policies');
        setPolicies(policiesRes.policies || []);

        // 2. If authenticated, start a session on backend
        if (isAuthenticated) {
          const sessionRes = await api.post('/simulation/start', {
            mode: scenarioParam ? 'SCENARIO' : 'SANDBOX',
            scenarioId: scenarioParam || null,
            customParams: scenarioParam === 'sunderpur-village' ? { initialWaterTable: 28.5, initialBudget: 55000 } : {}
          });
          setGameState(sessionRes.state);
        } else {
          // Local guest mode initial state
          setGameState({
            id: 'guest-session',
            mode: scenarioParam ? 'SCENARIO' : 'SANDBOX',
            scenarioId: scenarioParam || null,
            turn: 1,
            maxTurns: 12,
            season: 'MONSOON',
            seasonLabel: 'Monsoon Rains (High Infiltration)',
            initialWaterTable: 22.0,
            currentWaterTable: 22.0,
            annualExtraction: 135.0,
            annualRecharge: 140.0,
            stageOfExtraction: 96.4,
            waterQualityTds: 420.0,
            citizenHappiness: 78.0,
            foodSecurityIndex: 82.0,
            budget: 60000.0,
            sustainabilityScore: 70.0,
            enactedPolicies: [],
            extractionBreakdown: { agriculture: 97.2, domestic: 24.3, industrial: 13.5 },
            rechargeBreakdown: { naturalInfiltration: 105.0, rainwaterHarvesting: 14.0, checkDams: 21.0 },
            turnLogs: [
              {
                turn: 1,
                message: 'Simulation initialized. Watershed baseline groundwater depth is at 22.0 mbgl.'
              }
            ],
            status: 'IN_PROGRESS'
          });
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

  // Handle selecting / deselecting a policy
  const handleTogglePolicy = (policyId) => {
    if (selectedPolicies.includes(policyId)) {
      setSelectedPolicies(selectedPolicies.filter((id) => id !== policyId));
    } else {
      setSelectedPolicies([...selectedPolicies, policyId]);
    }
  };

  // Calculate total cost of currently selected policies
  const selectedCost = selectedPolicies.reduce((sum, id) => {
    const p = policies.find((item) => item.id === id);
    return sum + (p?.cost || 0);
  }, 0);

  // Execute Turn Action (Advances 1 season)
  const handleAdvanceTurn = async () => {
    if (!gameState || gameState.status !== 'IN_PROGRESS') return;
    setTurnExecuting(true);
    setError('');

    try {
      if (isAuthenticated && gameState.id !== 'guest-session') {
        const turnRes = await api.post('/simulation/turn', {
          sessionId: gameState.id,
          selectedPolicies
        });
        setGameState(turnRes.state);

        // Show narrative modal of turn outcomes
        const latestLog = turnRes.state.turnLogs[turnRes.state.turnLogs.length - 1];
        setTurnNarrativeModal(latestLog);

        // Victory celebration!
        if (turnRes.state.status === 'WON') {
          confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
        }
      } else {
        // Fallback local turn execution if user is playing as unauthenticated guest
        const nextTurn = gameState.turn + 1;
        const seasons = ['MONSOON', 'POST_MONSOON', 'SUMMER', 'DROUGHT_SHOCK'];
        const nextSeason = seasons[(gameState.turn) % 4];
        
        let newTable = gameState.currentWaterTable;
        let newBudget = gameState.budget - selectedCost + 20000;
        let newScore = gameState.sustainabilityScore;

        if (selectedPolicies.includes('DOM_ROOFTOP_RWH') || selectedPolicies.includes('IND_CHECK_DAMS_WATERSHED')) {
          newTable = Math.max(5.0, newTable - 1.4);
          newScore += 4;
        } else {
          newTable = newTable + 0.9;
          newScore -= 2;
        }

        const updated = {
          ...gameState,
          turn: nextTurn,
          season: nextSeason,
          currentWaterTable: Number(newTable.toFixed(2)),
          budget: newBudget,
          sustainabilityScore: Math.min(100, Math.max(0, newScore)),
          enactedPolicies: [...gameState.enactedPolicies, ...selectedPolicies],
          turnLogs: [
            ...gameState.turnLogs,
            {
              turn: gameState.turn,
              season: gameState.season,
              waterTable: newTable,
              message: `Turn ${gameState.turn} completed in ${gameState.season}. Water table is at ${newTable.toFixed(1)} mbgl.`
            }
          ]
        };
        setGameState(updated);
        setTurnNarrativeModal(updated.turnLogs[updated.turnLogs.length - 1]);
      }

      // Reset selection for the next turn
      setSelectedPolicies([]);
    } catch (err) {
      console.error('Turn execution error:', err);
      setError(err.message || 'Error executing simulation turn.');
    } finally {
      setTurnExecuting(false);
    }
  };

  // Restart Simulation
  const handleRestart = async () => {
    setSelectedPolicies([]);
    setTurnNarrativeModal(null);
    if (isAuthenticated) {
      const sessionRes = await api.post('/simulation/start', {
        mode: scenarioParam ? 'SCENARIO' : 'SANDBOX',
        scenarioId: scenarioParam || null
      });
      setGameState(sessionRes.state);
    } else {
      window.location.reload();
    }
  };

  // Export handlers (Unit I Streams & Zlib)
  const handleDownloadGzip = async () => {
    if (!gameState?.id || gameState.id === 'guest-session') {
      alert('Please sign in to record and stream compressed audit reports.');
      return;
    }
    try {
      await api.downloadGzipReport(gameState.id);
    } catch (e) {
      alert('Error exporting Gzip report: ' + e.message);
    }
  };

  const handleDownloadCsv = async () => {
    if (!gameState?.id || gameState.id === 'guest-session') {
      alert('Please sign in to export telemetry records.');
      return;
    }
    try {
      await api.downloadCsvReport(gameState.id);
    } catch (e) {
      alert('Error exporting CSV: ' + e.message);
    }
  };

  // Filtered policies by tab
  const filteredPolicies = policies.filter((p) => {
    if (activeTab === 'ALL') return true;
    return p.category === activeTab;
  });

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-400 font-medium">Calibrating Hydrological Basin & Piezometers...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top HUD: Turns, Status, Budget, Sustainability */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl flex flex-wrap items-center justify-between gap-4">
        {/* Left: Turn & Season */}
        <div className="flex items-center gap-4">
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
            {/* Turn Progress Line */}
            <div className="w-36 sm:w-48 h-2 bg-slate-800 rounded-full mt-1.5 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-teal-500 to-cyan-400 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, ((gameState?.turn || 1) / (gameState?.maxTurns || 12)) * 100)}%` }}
              />
            </div>
          </div>

          <CGWBStatusBadge stageOfExtraction={gameState?.stageOfExtraction || 85} />
        </div>

        {/* Center: Budget & Sustainability Gauges */}
        <div className="flex items-center gap-3 sm:gap-6">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block">Municipal Budget</span>
            <span className="font-mono text-lg sm:text-xl font-bold text-amber-400">
              ${(gameState?.budget || 0).toLocaleString()}
            </span>
          </div>

          <div className="h-8 w-px bg-slate-800" />

          <div className="text-right">
            <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block">Sustainability Score</span>
            <span className="font-mono text-lg sm:text-xl font-bold text-teal-300">
              {gameState?.sustainabilityScore?.toFixed(1)} / 100
            </span>
          </div>
        </div>

        {/* Right: Quick Action Controls */}
        <div className="flex items-center gap-2">
          {/* Export Stream Dropdown */}
          <button
            onClick={handleDownloadGzip}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
            title="Download Gzip-compressed audit log (Unit I Streams & Zlib)"
          >
            <Download className="w-3.5 h-3.5 text-teal-400" />
            <span className="hidden sm:inline">Export .json.gz</span>
          </button>

          <button
            onClick={handleDownloadCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors hidden md:flex"
            title="Download CSV telemetry stream"
          >
            <FileText className="w-3.5 h-3.5 text-cyan-400" />
            <span>CSV</span>
          </button>

          <button
            onClick={handleRestart}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            title="Restart Watershed Simulation"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Guest Mode Sign-in Reminder */}
      {!isAuthenticated && (
        <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-between text-xs text-teal-300">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-400 flex-shrink-0" />
            <span>You are playing in Guest Sandbox mode. Sign in to save games, earn badges, and join live multiplayer cohorts!</span>
          </div>
          <button
            onClick={onOpenAuth}
            className="px-3 py-1 rounded-lg bg-teal-500 text-slate-950 font-bold hover:bg-teal-400 transition-all flex-shrink-0"
          >
            Sign In / Register
          </button>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2 text-rose-300 text-xs">
          <AlertTriangle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Visual Hydrogeological Canvas (Cross-Section) */}
      <AquiferVisualizer state={gameState} />

      {/* Key Metric Ribbon */}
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
          subtext={gameState?.waterQualityTds > 600 ? 'High mineral dissolution' : 'Fresh potable quality'}
        />
      </div>

      {/* Policy Selection Console & Turn Controls */}
      <div className="p-5 sm:p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-teal-400" />
              Conservation Policy & Infrastructure Interventions
            </h3>
            <p className="text-xs text-slate-400">
              Select policies for this turn. Balance your treasury while managing groundwater demand and recharge.
            </p>
          </div>

          {/* Category Tabs */}
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold overflow-x-auto scrollbar-none">
            {['ALL', 'AGRICULTURE', 'DOMESTIC', 'INDUSTRIAL', 'RECHARGE'].map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveTab(cat)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                  activeTab === cat
                    ? 'bg-teal-500 text-slate-950 shadow-md font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {cat.charAt(0) + cat.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Policy Grid */}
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

        {/* Turn Execution Action Bar */}
        <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span>Selected for this turn: <strong>{selectedPolicies.length} policy</strong></span>
            <span>•</span>
            <span>Investment: <strong className="text-amber-400">${selectedCost.toLocaleString()}</strong></span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <Link
              to="/ai-advisor"
              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-purple-300 border border-purple-500/30 transition-all flex items-center gap-1.5"
            >
              <Bot className="w-4 h-4 text-purple-400" />
              Ask AquaMentor Advice
            </Link>

            <button
              onClick={handleAdvanceTurn}
              disabled={turnExecuting || gameState?.status !== 'IN_PROGRESS'}
              className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 shadow-lg shadow-teal-500/25 transition-all hover:scale-105 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              {turnExecuting ? 'Simulating Hydrology...' : 'Advance Season (Execute Turn)'}
            </button>
          </div>
        </div>
      </div>

      {/* Turn Result / Narrative Modal */}
      {turnNarrativeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-teal-400">
              <Sparkles className="w-5 h-5" />
              <h3 className="text-lg font-bold text-white">Season Report • Turn {turnNarrativeModal.turn}</h3>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed bg-slate-950 p-4 rounded-xl border border-slate-800">
              {turnNarrativeModal.message}
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-400">Water Table Depth:</span>
                <p className="text-base font-bold text-teal-300 font-mono mt-0.5">
                  {turnNarrativeModal.waterTable?.toFixed(1)} mbgl
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-400">Next Season:</span>
                <p className="text-base font-bold text-white font-mono mt-0.5">
                  {gameState?.season}
                </p>
              </div>
            </div>

            <button
              onClick={() => setTurnNarrativeModal(null)}
              className="w-full py-2.5 rounded-xl text-sm font-bold bg-teal-500 hover:bg-teal-400 text-slate-950 transition-colors"
            >
              Continue to Turn {gameState?.turn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
