// client/src/pages/Missions.jsx
// Interactive Neer Valley World Map + 8-Chapter Campaign + Custom Community Scenario Builder
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Play,
  Award,
  MapPin,
  BookOpen,
  CheckCircle2,
  Trash2,
  Compass,
  UserCheck
} from 'lucide-react';

const MAP_COORDS = [
  { x: 14, y: 32 },
  { x: 30, y: 58 },
  { x: 46, y: 28 },
  { x: 64, y: 54 },
  { x: 48, y: 74 },
  { x: 20, y: 76 },
  { x: 84, y: 68 },
  { x: 78, y: 26 }
];

export default function Missions({ onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();
  const [prebuilt, setPrebuilt] = useState([]);
  const [customList, setCustomList] = useState([]);
  const [activeTab, setActiveTab] = useState('CAMPAIGN');
  const [selectedChapter, setSelectedChapter] = useState(null);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [regionType, setRegionType] = useState('HARD_ROCK_DECCAN');
  const [initialWaterTableMbgl, setInitialWaterTableMbgl] = useState(25.0);
  const [background, setBackground] = useState('');
  const [challenge, setChallenge] = useState('');
  const [victoryCondition, setVictoryCondition] = useState('');
  const [createMsg, setCreateMsg] = useState('');

  async function loadScenarios() {
    setLoading(true);
    try {
      const [preRes, customRes] = await Promise.all([
        api.get('/scenarios/prebuilt'),
        api.get('/scenarios/custom')
      ]);
      const list = preRes.scenarios || [];
      setPrebuilt(list);
      if (list[0] && !selectedChapter) setSelectedChapter(list[0]);
      setCustomList(customRes.items || []);
    } catch (err) {
      console.error('Error loading scenarios:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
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
      setCreateMsg('Custom Scenario published to Mongoose Document Store!');
      setTitle('');
      setBackground('');
      setChallenge('');
      setVictoryCondition('');
      await loadScenarios();
      setActiveTab('CUSTOM');
    } catch (err) {
      alert(err.message || 'Error creating scenario');
    }
  };

  const handleDeleteCustom = async (id) => {
    try {
      await api.delete(`/scenarios/custom/${id}`);
      await loadScenarios();
    } catch (err) {
      alert(err.message || 'Failed to delete scenario');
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
              Neer Valley Story Campaign • 8 Chapters
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">
            World Map & Conservation Missions
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Explore distinct agro-climatic and coastal aquifers across Neer Valley or craft custom scenarios.
          </p>
        </div>

        <div className="flex bg-slate-900 p-1.5 rounded-xl border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('CAMPAIGN')}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeTab === 'CAMPAIGN' ? 'bg-teal-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            8-Chapter Campaign ({prebuilt.length})
          </button>
          <button
            onClick={() => setActiveTab('CUSTOM')}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeTab === 'CUSTOM' ? 'bg-teal-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Community ({customList.length})
          </button>
          <button
            onClick={() => setActiveTab('CREATE')}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeTab === 'CREATE' ? 'bg-teal-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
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

      {activeTab === 'CAMPAIGN' && (
        <div className="space-y-8">
          {/* Interactive Neer Valley World Map */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 relative h-72 sm:h-80 rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 via-teal-950/30 to-sky-950/40 overflow-hidden p-4 shadow-2xl">
              <div className="text-xs font-mono text-teal-400 uppercase tracking-wider">
                Neer Valley Interactive Basin Atlas
              </div>

              {/* Decorative River & Coastline SVG */}
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none opacity-35">
                <path d="M 8 15 Q 35 45, 50 38 T 90 68" stroke="#38bdf8" strokeWidth="1.5" fill="none" strokeDasharray="3 2" />
                <path d="M 86 0 Q 80 50, 92 100 L 100 100 L 100 0 Z" fill="#0284c7" opacity="0.35" />
              </svg>

              {prebuilt.map((ch, idx) => {
                const coord = MAP_COORDS[idx] || { x: 20 + idx * 10, y: 50 };
                const active = selectedChapter?.id === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChapter(ch)}
                    style={{ left: `${coord.x}%`, top: `${coord.y}%` }}
                    className={`-translate-x-1/2 -translate-y-1/2 absolute px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all flex items-center gap-1 ${
                      active
                        ? 'bg-teal-400 text-slate-950 border-white scale-110 z-20 shadow-lg shadow-teal-500/30'
                        : 'bg-slate-900/90 text-slate-200 border-slate-700 hover:border-teal-400 z-10'
                    }`}
                  >
                    <span className="font-mono text-[10px]">Ch.{ch.chapter || idx + 1}</span>
                    <span className="hidden sm:inline">{ch.regionName?.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>

            {selectedChapter && (
              <div className="p-5 rounded-2xl bg-slate-900 border border-teal-500/30 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-teal-400">CHAPTER 0{selectedChapter.chapter}</span>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${difficultyColors[selectedChapter.difficulty]}`}>
                      {selectedChapter.difficulty}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white leading-snug">{selectedChapter.title}</h3>
                  <p className="text-xs text-cyan-300 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {selectedChapter.region}
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">{selectedChapter.narrative.intro}</p>
                  {selectedChapter.mentorCharacter && (
                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-300">
                      <strong className="text-teal-300 flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5" /> {selectedChapter.mentorCharacter.name}:
                      </strong>
                      <span className="italic">"{selectedChapter.mentorCharacter.quote}"</span>
                    </div>
                  )}
                </div>

                <Link
                  to={`/simulator?scenario=${selectedChapter.id}&fresh=1`}
                  className="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 flex items-center justify-center gap-1.5 shadow-lg shadow-teal-500/20"
                >
                  <Play className="w-4 h-4 fill-current" /> Launch Chapter {selectedChapter.chapter}
                </Link>
              </div>
            )}
          </div>

          {/* Complete 8-Chapter Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {prebuilt.map((scen, idx) => (
              <div
                key={scen.id}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 shadow-xl flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-teal-400">CHAPTER 0{scen.chapter || idx + 1}</span>
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${difficultyColors[scen.difficulty]}`}>
                      {scen.difficulty}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white mt-1.5">{scen.title}</h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span>{scen.regionName}</span>
                    <span>•</span>
                    <span>Depth: <strong className="text-white font-mono">{scen.initialWaterTable} mbgl</strong></span>
                    <span>•</span>
                    <span>TDS: <strong className="text-cyan-300 font-mono">{scen.initialTds || 400} mg/L</strong></span>
                  </div>
                  <p className="mt-2.5 text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                    {scen.narrative.challenge}
                  </p>
                  <p className="mt-2 text-xs text-teal-300">
                    <strong>Victory:</strong> {scen.narrative.victoryCondition}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs text-amber-400">
                    <Award className="w-4 h-4" /> {(scen.badgeAward || '').replace(/_/g, ' ')}
                  </span>
                  <Link
                    to={`/simulator?scenario=${scen.id}&fresh=1`}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-teal-500 hover:bg-teal-400 text-slate-950 flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> Play Chapter
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'CUSTOM' && (
        <div className="space-y-4">
          {customList.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-slate-900 border border-slate-800 text-slate-400">
              <BookOpen className="w-8 h-8 mx-auto text-slate-500 mb-2" />
              <p>No community scenarios published yet. Create one to share with your cohort!</p>
              <button onClick={() => setActiveTab('CREATE')} className="mt-3 px-4 py-2 rounded-xl text-xs font-bold bg-teal-500 text-slate-950">
                Create Custom Scenario
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {customList.map((item) => (
                <div key={item._id} className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                        {item.regionType}
                      </span>
                      {(user?.id === item.creatorId || user?.role === 'ADMIN') && (
                        <button onClick={() => handleDeleteCustom(item._id)} className="text-rose-400 hover:text-rose-300" title="Delete Scenario">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <h4 className="text-base font-bold text-white mt-2">{item.title}</h4>
                    <p className="text-xs text-slate-300 mt-1 line-clamp-3">{item.narrative?.background}</p>
                    <div className="text-xs text-slate-400 pt-2 mt-2 border-t border-slate-800">
                      Initial Table: <strong className="text-white font-mono">{item.initialWaterTableMbgl} mbgl</strong>
                    </div>
                  </div>
                  <Link
                    to={`/simulator?scenario=${item.slug || item._id}&fresh=1`}
                    className="block text-center w-full py-2 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-teal-300 border border-slate-700"
                  >
                    Play Custom Scenario
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'CREATE' && (
        <div className="max-w-2xl mx-auto p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-5">
          <div>
            <h3 className="text-lg font-bold text-white">Design Custom Groundwater Scenario</h3>
            <p className="text-xs text-slate-400">Saved in Mongoose Document Store (Unit IV) and instantly playable in Phaser 2.5D.</p>
          </div>
          <form onSubmit={handleCreateCustom} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Scenario Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Coastal Salinity Challenge of Kutch"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Geological Region</label>
                <select value={regionType} onChange={(e) => setRegionType(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white">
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
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Historical Background Narrative</label>
              <textarea required rows={3} value={background} onChange={(e) => setBackground(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Core Challenge</label>
              <input type="text" required value={challenge} onChange={(e) => setChallenge(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Victory Condition</label>
              <input type="text" required value={victoryCondition} onChange={(e) => setVictoryCondition(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white" />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl text-sm font-bold bg-teal-500 hover:bg-teal-400 text-slate-950">
              Publish Custom Scenario
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
