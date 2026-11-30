// client/src/pages/StudentDashboard.jsx
// Student Learning Cockpit: SVG Pentagon Radar, Pre/Post Impact Assessment, Hydro-Journal, Pledges & Printable Certificate
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import MetricCard from '../components/MetricCard';
import {
  User,
  Award,
  Layers,
  Sparkles,
  TrendingUp,
  Lightbulb,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Printer,
  Lock,
  Plus,
  Download,
  Trophy,
  History
} from 'lucide-react';

function CompetencyPentagonRadar({ radar }) {
  if (!radar || radar.length < 3) return null;
  const cx = 130;
  const cy = 125;
  const maxR = 82;
  const n = radar.length;

  const pt = (idx, ratio) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / n;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  };

  const dataPoly = radar.map((r, i) => pt(i, Math.max(0.1, (r.value || 0) / 100)).join(',')).join(' ');

  return (
    <svg viewBox="0 0 260 250" className="w-full max-w-[280px] mx-auto">
      {[0.25, 0.5, 0.75, 1.0].map((ring) => (
        <polygon
          key={ring}
          points={radar.map((_, i) => pt(i, ring).join(',')).join(' ')}
          fill="none"
          stroke="#1e293b"
          strokeWidth="1"
        />
      ))}
      {radar.map((item, i) => {
        const [ox, oy] = pt(i, 1);
        const [lx, ly] = pt(i, 1.18);
        return (
          <g key={item.subject}>
            <line x1={cx} y1={cy} x2={ox} y2={oy} stroke="#1e293b" strokeWidth="1" />
            <text x={lx} y={ly} textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontWeight="600">
              {item.subject.split(' ')[0]} ({item.value}%)
            </text>
          </g>
        );
      })}
      <polygon points={dataPoly} fill="rgba(45, 212, 191, 0.25)" stroke="#2dd4bf" strokeWidth="2" />
      {radar.map((item, i) => {
        const [dx, dy] = pt(i, Math.max(0.1, (item.value || 0) / 100));
        return <circle key={i} cx={dx} cy={dy} r="3.5" fill="#2dd4bf" />;
      })}
    </svg>
  );
}

export default function StudentDashboard({ onOpenAuth }) {
  const { user, isAuthenticated, refreshUser } = useAuth();
  const [data, setData] = useState(null);
  const [cards, setCards] = useState([]);
  const [impactQuestions, setImpactQuestions] = useState([]);
  const [impactPhase, setImpactPhase] = useState('POST');
  const [impactAnswers, setImpactAnswers] = useState([]);
  const [impactOpen, setImpactOpen] = useState(false);

  // Conservation Pledge Form
  const [pledgeTitle, setPledgeTitle] = useState('');
  const [pledgeCategory, setPledgeCategory] = useState('LEAK_FIX');
  const [pledgeReflection, setPledgeReflection] = useState('');
  const [pledgeLiters, setPledgeLiters] = useState(5000);
  const [pledgeMsg, setPledgeMsg] = useState('');

  // 1:1 UserProfile Hydrological Preferences
  const [district, setDistrict] = useState('Pune');
  const [preferredBasin, setPreferredBasin] = useState('Sunderpur Alluvial Basin');
  const [dailyGoalLiters, setDailyGoalLiters] = useState(135);
  const [profileMsg, setProfileMsg] = useState('');

  // Verified Challenges & Immutable XP Audit Ledger (JalRakshak Integration)
  const [challenges, setChallenges] = useState([]);
  const [xpTransactions, setXpTransactions] = useState([]);
  const [challengeMsg, setChallengeMsg] = useState('');

  const [loading, setLoading] = useState(true);

  async function loadAll() {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      const [dashRes, cardsRes, impRes, chalRes, xpRes] = await Promise.all([
        api.get('/analytics/dashboard'),
        api.get('/learning/knowledge-cards'),
        api.get('/learning/assessment/questions'),
        api.get('/learning/challenges').catch(() => ({ challenges: [] })),
        api.get('/analytics/xp-ledger').catch(() => ({ transactions: [] }))
      ]);
      setData(dashRes);
      if (dashRes.profile) {
        setDistrict(dashRes.profile.district || 'Pune');
        setPreferredBasin(dashRes.profile.preferredBasin || 'Sunderpur Alluvial Basin');
        setDailyGoalLiters(dashRes.profile.dailyGoalLiters || 135);
      }
      setCards(cardsRes.cards || []);
      setChallenges(chalRes.challenges || []);
      setXpTransactions(xpRes.transactions || []);
      const qs = impRes.questions || [];
      setImpactQuestions(qs);
      setImpactAnswers(new Array(qs.length).fill(null));
      setImpactPhase(dashRes.learningImpact?.preAssessment ? 'POST' : 'PRE');
    } catch (err) {
      console.error('Error loading dashboard:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, [isAuthenticated]);

  const handleSubmitImpact = async (e) => {
    e.preventDefault();
    try {
      await api.post('/learning/assessment', { phase: impactPhase, answers: impactAnswers });
      setImpactOpen(false);
      await loadAll();
      refreshUser();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleLogPledge = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/learning/pledges', {
        title: pledgeTitle,
        category: pledgeCategory,
        reflection: pledgeReflection,
        estimatedLitersYear: Number(pledgeLiters)
      });
      setPledgeMsg(res.message);
      setPledgeTitle('');
      setPledgeReflection('');
      await loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/auth/profile', {
        district,
        preferredBasin,
        dailyGoalLiters: Number(dailyGoalLiters)
      });
      setProfileMsg(res.message || 'Preferences saved to PostgreSQL/Prisma UserProfile!');
      setTimeout(() => setProfileMsg(''), 4000);
      await loadAll();
      refreshUser();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleJoinChallenge = async (challengeId) => {
    try {
      const res = await api.post(`/learning/challenges/${challengeId}/join`, {});
      setChallengeMsg(res.message);
      await loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleVerifyChallenge = async (challengeId) => {
    try {
      const res = await api.post(`/learning/challenges/${challengeId}/verify`, {});
      setChallengeMsg(res.message);
      await loadAll();
      refreshUser();
    } catch (err) {
      setChallengeMsg(err.message);
    }
  };

  const handlePrintCertificate = () => {
    const win = window.open('', '_blank', 'width=900,height=650');
    if (!win) return;
    win.document.write(`
      <html><head><title>AquaQuest Hydro-Guardian Certificate</title>
      <style>body{font-family:system-ui,sans-serif;background:#0f172a;color:#0f172a;padding:40px;display:flex;justify-content:center}
      .cert{background:#fff;border:10px double #0d9488;padding:48px;max-width:740px;text-align:center;border-radius:16px}
      h1{color:#0f766e;margin:0 0 8px} h2{font-size:32px;margin:16px 0} .meta{color:#475569;font-size:14px}
      .stats{display:flex;justify-content:space-around;margin:28px 0;padding:16px;background:#f0fdfa;border-radius:10px}
      </style></head><body><div class="cert">
      <div class="meta">AQUAQUEST: GUARDIANS OF THE HIDDEN AQUIFER • AWD INT222</div>
      <h1>Certificate of Groundwater Stewardship</h1>
      <p>Proudly awarded to</p>
      <h2>${user?.fullName}</h2>
      <p>Eco-Rank: <strong>${data?.stats?.ecoRank || 'Aquifer Steward'}</strong> (Level ${data?.stats?.level || 1})</p>
      <div class="stats">
        <div><strong>${data?.stats?.waterConservationScore || 50}/100</strong><br/>Conservation Score</div>
        <div><strong>${data?.stats?.gamesWon || 0}</strong><br/>Basins Restored</div>
        <div><strong>${(data?.stats?.verifiedLitersSaved || 0).toLocaleString()} L</strong><br/>Verified Water Impact</div>
      </div>
      <p class="meta">Issued on ${new Date().toLocaleDateString()} • Grounded in CGWB Hydrogeology Principles</p>
      </div><script>window.print();</script></body></html>
    `);
    win.document.close();
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 text-center rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <User className="w-10 h-10 mx-auto text-teal-400" />
        <h2 className="text-xl font-bold text-white">Student Learning Cockpit</h2>
        <p className="text-xs text-slate-400">
          Sign in to view your competency radar, pre/post learning impact score, Hydro-Journal knowledge cards, and certificate.
        </p>
        <button onClick={onOpenAuth} className="w-full py-2.5 rounded-xl text-xs font-bold bg-teal-500 text-slate-950">
          Sign In / Register
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const radar = data?.competencyRadar || [];
  const impact = data?.learningImpact || {};
  const achievements = data?.achievements || [];
  const recentSessions = data?.recentSessions || [];
  const pledges = data?.pledges || [];
  const recommendations = data?.recommendations || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Profile & Eco-Rank Header */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4 text-center md:text-left">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-teal-500 to-cyan-400 p-0.5 flex-shrink-0">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-2xl font-bold text-teal-300">
              {user?.fullName?.charAt(0) || 'A'}
            </div>
          </div>
          <div>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <h1 className="text-2xl font-bold text-white">{user?.fullName}</h1>
              <span className="text-[10px] font-bold bg-teal-500/15 text-teal-300 border border-teal-500/30 px-2.5 py-0.5 rounded-full uppercase">
                {stats.ecoRank || 'Droplet Scout'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              @{user?.username} • {stats.knowledgeCardsUnlocked || 0} Cards • {stats.detectiveSolvedCount || 0} Cases • {stats.dropByDropStars || 0}/15 Dewdrop Stars • Oasis Best {(stats.sanctuaryBestScore || 0).toLocaleString()} pts
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handlePrintCertificate}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/30 flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" /> Print Certificate
          </button>

          <a
            href={`/api/v1/export/certificates/${encodeURIComponent(user?.fullName || 'Aquifer Steward')}.svg?rank=${encodeURIComponent(stats.ecoRank || 'Droplet Scout')}&score=${stats.waterConservationScore || 65}`}
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> SVG Certificate
          </a>

          <div className="w-56 bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span className="text-teal-400">Level {stats.level || 1}</span>
              <span className="text-slate-400 font-mono">{stats.totalXp || 0} XP</span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-teal-400 to-cyan-400" style={{ width: `${Math.min(100, ((stats.totalXp || 0) % 200) / 2)}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* 1:1 UserProfile Preferences Persistence */}
      <form onSubmit={handleSaveProfile} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">Your Hydrological Profile &amp; Daily Conservation Target (1:1 Relational Record)</h3>
            <p className="text-slate-400">Stored transactionally in `UserProfile` with one-to-one foreign-key integrity.</p>
          </div>
          {profileMsg && <span className="text-teal-300 font-semibold">{profileMsg}</span>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-slate-400 mb-1">District / City</label>
            <input type="text" value={district} onChange={(e) => setDistrict(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-slate-400 mb-1">Focus Watershed Basin</label>
            <input type="text" value={preferredBasin} onChange={(e) => setPreferredBasin(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
          </div>
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="block text-slate-400 mb-1">Target LPCD</label>
              <input type="number" min="20" max="1000" value={dailyGoalLiters} onChange={(e) => setDailyGoalLiters(Number(e.target.value))} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold">
              Save
            </button>
          </div>
        </div>
      </form>

      {/* Stats Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetricCard label="Conservation Score" value={stats.waterConservationScore || 50} unit="/ 100" color="teal" subtext="Stewardship index" />
        <MetricCard label="Basins Restored" value={stats.gamesWon || 0} unit={`/ ${stats.totalGames || 0}`} color="cyan" subtext="Campaign wins" />
        <MetricCard label="Verified Real Impact" value={(stats.verifiedLitersSaved || 0).toLocaleString()} unit="L/yr" color="emerald" subtext="Teacher-verified pledges" />
        <MetricCard label="Learning Impact Gain" value={impact.learningGain !== null ? `${impact.learningGain >= 0 ? '+' : ''}${impact.learningGain}%` : 'Pending'} unit="" color="amber" subtext="Pre vs Post assessment" />
      </div>

      {/* Learning Impact Assessment Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 to-teal-950/30 border border-teal-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-teal-400" /> AquaQuest Measurable Learning Impact System
          </h3>
          <p className="text-xs text-slate-300 mt-1">
            Pre-Campaign Baseline: <strong>{impact.preAssessment ? `${impact.preAssessment.overallScore}%` : 'Not Taken'}</strong> • Post-Campaign Score: <strong>{impact.postAssessment ? `${impact.postAssessment.overallScore}%` : 'Not Taken'}</strong>
          </p>
        </div>
        <button
          onClick={() => setImpactOpen(!impactOpen)}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-teal-500 hover:bg-teal-400 text-slate-950 flex-shrink-0"
        >
          {impactOpen ? 'Close Assessment' : `Take ${impactPhase}-Campaign Assessment (+40 XP)`}
        </button>
      </div>

      {impactOpen && (
        <form onSubmit={handleSubmitImpact} className="p-6 rounded-2xl bg-slate-900 border border-teal-500/40 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h4 className="text-base font-bold text-white">{impactPhase}-Campaign 4-Dimension Check (Knowledge, Application, Decision, Awareness)</h4>
            <select value={impactPhase} onChange={(e) => setImpactPhase(e.target.value)} className="px-2.5 py-1 bg-slate-950 border border-slate-700 rounded text-white">
              <option value="PRE">PRE-Campaign</option>
              <option value="POST">POST-Campaign</option>
            </select>
          </div>
          {impactQuestions.map((q, idx) => (
            <div key={q.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="font-semibold text-white">[{q.dimension}] {q.question}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, oi) => (
                  <label key={oi} className="flex items-center gap-2 p-2 rounded bg-slate-900 border border-slate-800 cursor-pointer">
                    <input
                      type="radio"
                      name={`imp-${idx}`}
                      checked={impactAnswers[idx] === oi}
                      onChange={() => {
                        const copy = [...impactAnswers];
                        copy[idx] = oi;
                        setImpactAnswers(copy);
                      }}
                    />
                    <span className="text-slate-200">{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
          <button type="submit" disabled={impactAnswers.some((a) => a === null)} className="px-6 py-2.5 rounded-xl bg-teal-500 text-slate-950 font-bold disabled:opacity-40">
            Submit Impact Assessment
          </button>
        </form>
      )}

      {/* Radar + Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">5-Dimension Competency Radar</h3>
            <span className="text-xs text-slate-400">Computed from Quiz + Sim + Lab</span>
          </div>
          <CompetencyPentagonRadar radar={radar} />
        </div>

        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2 mb-3">
              <Lightbulb className="w-5 h-5 text-amber-400" /> Adaptive Learning Recommendations
            </h3>
            <div className="space-y-2.5">
              {recommendations.map((tip, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-teal-400 flex-shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </div>
          <Link to="/ai-advisor" className="text-xs font-bold text-teal-400 hover:text-teal-300 flex items-center gap-1">
            Open AquaMentor RAG Tutor <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Hydro-Journal Knowledge Cards */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-cyan-400" /> Hydro-Journal Knowledge Cards ({cards.filter((c) => c.unlocked).length}/{cards.length} Unlocked)
          </h3>
          <span className="text-xs text-slate-400">Complete missions & find hidden structures to unlock</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {cards.map((c) => (
            <div key={c.code} className={`p-4 rounded-xl border space-y-2 ${c.unlocked ? 'bg-slate-950 border-teal-500/40' : 'bg-slate-950/40 border-slate-800 opacity-70'}`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-cyan-300 uppercase">{c.category}</span>
                {c.unlocked ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Lock className="w-3.5 h-3.5 text-slate-500" />}
              </div>
              <h4 className="font-bold text-white">{c.title}</h4>
              <p className="text-slate-300 leading-relaxed">{c.unlocked ? c.summary : 'Complete corresponding campaign chapter or explore hidden map spots to unlock.'}</p>
              {c.unlocked && c.keyFormulaOrMetric && (
                <div className="font-mono text-[10px] text-teal-300 bg-slate-900 p-1.5 rounded border border-slate-800">{c.keyFormulaOrMetric}</div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Real-World Conservation Journal & Pledges */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleLogPledge} className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-400" /> Log Real-World Conservation Action
          </h3>
          <p className="text-slate-400">
            Actions begin as <strong className="text-amber-300">SELF_REPORTED</strong> and count toward verified impact once approved by your teacher.
          </p>
          {pledgeMsg && <div className="p-2.5 rounded-lg bg-teal-500/15 text-teal-300 border border-teal-500/30">{pledgeMsg}</div>}
          <input type="text" required value={pledgeTitle} onChange={(e) => setPledgeTitle(e.target.value)} placeholder="e.g. Fixed 2 leaking taps & audited terrace RWH" className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
          <div className="grid grid-cols-2 gap-2">
            <select value={pledgeCategory} onChange={(e) => setPledgeCategory(e.target.value)} className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white">
              <option value="LEAK_FIX">Leak Repair</option>
              <option value="AUDIT">School/Home Audit</option>
              <option value="RWH_DOC">RWH Documentation</option>
              <option value="AWARENESS">Awareness Poster</option>
            </select>
            <input type="number" min="100" value={pledgeLiters} onChange={(e) => setPledgeLiters(e.target.value)} placeholder="Est. Liters/yr" className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
          </div>
          <textarea rows={2} required value={pledgeReflection} onChange={(e) => setPledgeReflection(e.target.value)} placeholder="Reflect on what you observed and measured..." className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold">
            Record Conservation Action
          </button>
        </form>

        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
          <h3 className="text-base font-bold text-white">Your Conservation Log ({pledges.length})</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {pledges.map((p) => (
              <div key={p.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="flex items-center justify-between">
                  <strong className="text-white">{p.title}</strong>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${p.status === 'VERIFIED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                    {p.status}
                  </span>
                </div>
                <p className="text-slate-400">{p.reflection}</p>
                <div className="text-teal-300 font-mono">Est. Impact: {(p.estimatedLitersYear || 0).toLocaleString()} L/yr</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Verified Daily & Weekly Challenges + Immutable XP Audit Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" /> Verified Watershed Challenges ({challenges.length})
            </h3>
            <span className="text-[11px] text-slate-400">Criteria checked against DB telemetry</span>
          </div>
          {challengeMsg && (
            <div className="p-2.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-200">{challengeMsg}</div>
          )}
          <div className="space-y-2.5 max-h-72 overflow-y-auto">
            {challenges.map((ch) => (
              <div key={ch.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold text-[10px]">
                      {ch.challengeType}
                    </span>
                    <strong className="text-white">{ch.title}</strong>
                  </div>
                  <span className="font-mono font-bold text-teal-300">+{ch.xpReward} XP</span>
                </div>
                <p className="text-slate-400 leading-relaxed">{ch.description}</p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-slate-500 font-mono">
                    Ends {new Date(ch.endDate).toLocaleDateString()}
                  </span>
                  {ch.isCompleted ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verified &amp; Claimed
                    </span>
                  ) : !ch.joined ? (
                    <button
                      type="button"
                      onClick={() => handleJoinChallenge(ch.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold border border-slate-700"
                    >
                      Join Challenge
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleVerifyChallenge(ch.id)}
                      className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold"
                    >
                      Verify &amp; Claim XP
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <History className="w-5 h-5 text-cyan-400" /> Immutable XP Audit Ledger ({xpTransactions.length})
            </h3>
            <span className="text-[11px] text-slate-400">Append-only DB reward trail</span>
          </div>
          {xpTransactions.length === 0 ? (
            <p className="text-slate-500">Complete quizzes, Drop-by-Drop levels, oasis waves, cards, or challenges to build your audited XP ledger.</p>
          ) : (
            <div className="overflow-x-auto max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 sticky top-0">
                  <tr>
                    <th className="py-2 px-2.5">Source</th>
                    <th className="py-2 px-2.5">Reason</th>
                    <th className="py-2 px-2.5 text-right">XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {xpTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2 px-2.5 font-mono text-[10px] text-cyan-300">{tx.sourceType}</td>
                      <td className="py-2 px-2.5 text-slate-200">{tx.reason}</td>
                      <td className="py-2 px-2.5 text-right font-mono font-bold text-emerald-400">+{tx.amount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Achievements & Recent Sessions */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-400" /> Earned Badges ({achievements.length})
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {achievements.map((ach) => (
            <div key={ach.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-3">
              <Award className="w-6 h-6 text-amber-400 flex-shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">{ach.title}</div>
                <span className="text-[10px] text-amber-400 font-mono">+{ach.xpReward} XP</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Layers className="w-5 h-5 text-cyan-400" /> Recent Simulations
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2 px-3">Scenario / Mode</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3">Water Table</th>
                <th className="py-2 px-3">Sustainability</th>
                <th className="py-2 px-3">Turn</th>
                <th className="py-2 px-3 text-right">A4 Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {recentSessions.map((s) => (
                <tr key={s.id}>
                  <td className="py-2.5 px-3 text-white font-semibold">{s.scenarioId || s.mode}</td>
                  <td className="py-2.5 px-3 text-teal-300 font-mono">{s.status}</td>
                  <td className="py-2.5 px-3 font-mono">{s.currentWaterTable} mbgl</td>
                  <td className="py-2.5 px-3 font-mono text-amber-400 font-bold">{s.sustainabilityScore}</td>
                  <td className="py-2.5 px-3 text-slate-400">{s.currentTurn}/{s.maxTurns}</td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => api.downloadSessionHtmlReport(s.id).catch((e) => alert(e.message))}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 font-semibold"
                    >
                      <Printer className="w-3 h-3" /> Print A4
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
