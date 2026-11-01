// client/src/pages/Missions.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Shield,
  Play,
  Award,
  Layers,
  MapPin,
  Clock,
  Sparkles,
  Plus,
  BookOpen,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

export default function Missions({ onOpenAuth }) {
  const { isAuthenticated } = useAuth();
  const [prebuilt, setPrebuilt] = useState([]);
  const [customList, setCustomList] = useState([]);
  const [activeTab, setActiveTab] = useState('CAMPAIGN'); // 'CAMPAIGN' | 'CUSTOM' | 'CREATE'
  const [loading, setLoading] = useState(true);

  // Custom scenario creation form
  const [title, setTitle] = useState('');
  const [regionType, setRegionType] = useState('HARD_ROCK_DECCAN');
  const [initialWaterTableMbgl, setInitialWaterTableMbgl] = useState(25.0);
  const [background, setBackground] = useState('');
  const [challenge, setChallenge] = useState('');
  const [victoryCondition, setVictoryCondition] = useState('');
  const [createMsg, setCreateMsg] = useState('');

  useEffect(() => {
    async function loadScenarios() {
      setLoading(true);
      try {
        const preRes = await api.get('/scenarios/prebuilt');
        setPrebuilt(preRes.scenarios || []);

        const customRes = await api.get('/scenarios/custom');
        setCustomList(customRes.items || []);
      } catch (err) {
        console.error('Error loading scenarios:', err);
      } finally {
        setLoading(false);
      }
    }
    loadScenarios();
  }, []);

  const handleCreateCustom = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    try {
      await api.post('/scenarios/custom', {
        title,
        regionType,
        initialWaterTableMbgl: Number(initialWaterTableMbgl),
        narrative: { background, challenge, victoryCondition }
      });
      setCreateMsg('Custom Scenario published successfully to MongoDB document repository!');
      setTitle('');
      setBackground('');
      setChallenge('');
      setVictoryCondition('');
      // Refresh list
      const customRes = await api.get('/scenarios/custom');
      setCustomList(customRes.items || []);
      setActiveTab('CUSTOM');
    } catch (err) {
      alert(err.message || 'Error creating scenario');
    }
  };

  const difficultyColors = {
    EASY: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    MEDIUM: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30',
    HARD: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    EXPERT: 'bg-rose-500/10 text-rose-300 border-rose-500/30'
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">Story Campaigns</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">
            Groundwater Conservation Missions
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Apply hydrogeological interventions to rescue over-exploited watersheds from disaster.
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="flex bg-slate-900 p-1.5 rounded-xl border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('CAMPAIGN')}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeTab === 'CAMPAIGN'
                ? 'bg-teal-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Official Missions (4)
          </button>
          <button
            onClick={() => setActiveTab('CUSTOM')}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeTab === 'CUSTOM'
                ? 'bg-teal-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Community Scenarios ({customList.length})
          </button>
          <button
            onClick={() => setActiveTab('CREATE')}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeTab === 'CREATE'
                ? 'bg-teal-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            + Create Scenario
          </button>
        </div>
      </div>

      {createMsg && (
        <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{createMsg}</span>
        </div>
      )}

      {/* Tab 1: Official Campaign Missions */}
      {activeTab === 'CAMPAIGN' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {prebuilt.map((scen, idx) => (
            <div
              key={scen.id}
              className="p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 shadow-xl transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-teal-400">
                    MISSION 0{idx + 1}
                  </span>
                  <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${difficultyColors[scen.difficulty] || 'bg-slate-800'}`}>
                    {scen.difficulty}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-white mt-2">
                  {scen.title}
                </h3>

                <div className="mt-2 flex items-center gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                    {scen.region}
                  </span>
                  <span>•</span>
                  <span>Initial Table: <strong className="text-white font-mono">{scen.initialWaterTable} mbgl</strong></span>
                </div>

                {/* Narrative Intro */}
                <p className="mt-3 text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                  {scen.narrative.intro}
                </p>

                {/* Challenge & Victory Conditions */}
                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-start gap-2">
                    <span className="text-amber-400 font-bold flex-shrink-0">Challenge:</span>
                    <span className="text-slate-300">{scen.narrative.challenge}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-teal-400 font-bold flex-shrink-0">Victory:</span>
                    <span className="text-slate-300">{scen.narrative.victoryCondition}</span>
                  </div>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs text-amber-400">
                  <Award className="w-4 h-4" />
                  <span>Award: {scen.badgeAward.replace(/_/g, ' ')}</span>
                </div>

                <Link
                  to={`/simulator?scenario=${scen.id}`}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 shadow-md shadow-teal-500/20 transition-all hover:scale-105 flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Launch Mission
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Custom Community Scenarios */}
      {activeTab === 'CUSTOM' && (
        <div className="space-y-4">
          {customList.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-slate-900 border border-slate-800 text-slate-400">
              <BookOpen className="w-8 h-8 mx-auto text-slate-500 mb-2" />
              <p>No community scenarios published yet. Be the first to publish one!</p>
              <button
                onClick={() => setActiveTab('CREATE')}
                className="mt-3 px-4 py-2 rounded-xl text-xs font-bold bg-teal-500 text-slate-950"
              >
                Create Custom Scenario
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {customList.map((item) => (
                <div key={item._id} className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <span className="text-[10px] font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                    {item.regionType}
                  </span>
                  <h4 className="text-base font-bold text-white">{item.title}</h4>
                  <p className="text-xs text-slate-300 line-clamp-3">{item.narrative?.background}</p>
                  <div className="text-xs text-slate-400 pt-2 border-t border-slate-800">
                    Initial Table: <strong className="text-white font-mono">{item.initialWaterTableMbgl} mbgl</strong>
                  </div>
                  <Link
                    to={`/simulator?scenario=${item.slug || item._id}`}
                    className="block text-center w-full py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-teal-300 border border-slate-700"
                  >
                    Play Custom Scenario
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Create Custom Scenario (Unit IV Mongoose Document Store) */}
      {activeTab === 'CREATE' && (
        <div className="max-w-2xl mx-auto p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-5">
          <div>
            <h3 className="text-lg font-bold text-white">Design Custom Groundwater Scenario</h3>
            <p className="text-xs text-slate-400">
              Create an environmental challenge for your classmates or students (Saved in Mongoose Document Store).
            </p>
          </div>

          <form onSubmit={handleCreateCustom} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Scenario Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. The Coastal Salinity Crisis of Saurashtra"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Geological Region</label>
                <select
                  value={regionType}
                  onChange={(e) => setRegionType(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-teal-500"
                >
                  <option value="HARD_ROCK_DECCAN">Hard-Rock Deccan Basalt</option>
                  <option value="ALLUVIAL_PLAIN">Indo-Gangetic Alluvium</option>
                  <option value="COASTAL_AQUIFER">Coastal Saline Aquifer</option>
                  <option value="ARID_DESERT">Arid Desert Basin</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Initial Water Table (mbgl)</label>
                <input
                  type="number"
                  step="0.5"
                  min="5"
                  max="60"
                  required
                  value={initialWaterTableMbgl}
                  onChange={(e) => setInitialWaterTableMbgl(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Historical Background Narrative</label>
              <textarea
                required
                rows={3}
                value={background}
                onChange={(e) => setBackground(e.target.value)}
                placeholder="Describe the watershed history, crop patterns, and how over-pumping started..."
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Core Challenge & Obstacles</label>
              <input
                type="text"
                required
                value={challenge}
                onChange={(e) => setChallenge(e.target.value)}
                placeholder="e.g. Cut agricultural water draft by 30% while avoiding crop failures"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Victory Condition</label>
              <input
                type="text"
                required
                value={victoryCondition}
                onChange={(e) => setVictoryCondition(e.target.value)}
                placeholder="e.g. Bring water table to < 18 mbgl and maintain Sustainability > 80"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-sm font-bold bg-teal-500 hover:bg-teal-400 text-slate-950 transition-all shadow-md shadow-teal-500/20"
            >
              Publish Custom Scenario
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
