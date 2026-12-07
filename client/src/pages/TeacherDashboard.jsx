// client/src/pages/TeacherDashboard.jsx
// Teacher Classroom Command Center: Cohorts, Challenge Assigner, Misconception Heatmap, Pledge Verification, AI Quiz Builder & CSV Export
import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import MetricCard from '../components/MetricCard';
import {
  Award,
  Users,
  Plus,
  CheckCircle2,
  Download,
  Sparkles,
  AlertTriangle,
  ClipboardCheck
} from 'lucide-react';

export default function TeacherDashboard({ onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);

  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomCode, setNewRoomCode] = useState('');
  const [newRoomDesc, setNewRoomDesc] = useState('');
  const [formMsg, setFormMsg] = useState('');

  // Assign challenge form
  const [challengeClassroomId, setChallengeClassroomId] = useState('');
  const [challengeTitle, setChallengeTitle] = useState('');
  const [challengeScenario, setChallengeScenario] = useState('sunderpur-village');

  // AI Quiz Draft Generator
  const [aiTopic, setAiTopic] = useState('RECHARGE');
  const [aiDifficulty, setAiDifficulty] = useState('INTERMEDIATE');
  const [aiDraftQuestions, setAiDraftQuestions] = useState([]);
  const [aiDraftSource, setAiDraftSource] = useState('');
  const [quizTitle, setQuizTitle] = useState('');

  async function loadTeacherData() {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      const [anRes, crRes] = await Promise.all([
        api.get('/analytics/teacher').catch(() => null),
        api.get('/classrooms/my').catch(() => ({ classrooms: [] }))
      ]);
      if (anRes) setAnalytics(anRes);
      const list = crRes?.classrooms || [];
      setClassrooms(list);
      if (list[0] && !challengeClassroomId) setChallengeClassroomId(list[0].id);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTeacherData();
  }, [isAuthenticated]);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/classrooms', {
        name: newRoomName,
        code: newRoomCode.toUpperCase().trim(),
        description: newRoomDesc
      });
      setFormMsg(`Classroom ${res.classroom.name} (PIN: ${res.classroom.code}) created!`);
      setNewRoomName('');
      setNewRoomCode('');
      setNewRoomDesc('');
      await loadTeacherData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAssignChallenge = async (e) => {
    e.preventDefault();
    try {
      await api.post('/classrooms/challenges', {
        classroomId: challengeClassroomId,
        title: challengeTitle,
        scenarioId: challengeScenario
      });
      setFormMsg(`Assigned challenge "${challengeTitle}" to classroom!`);
      setChallengeTitle('');
      await loadTeacherData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleVerifyPledge = async (pledgeId) => {
    try {
      await api.patch(`/learning/pledges/${pledgeId}/verify`, { status: 'VERIFIED' });
      setFormMsg('Verified student conservation pledge (+50 XP awarded to student)!');
      await loadTeacherData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleGenerateAiDraft = async () => {
    try {
      const res = await api.post('/ai-advisor/generate-quiz', {
        topic: aiTopic,
        difficulty: aiDifficulty,
        count: 3
      });
      setAiDraftQuestions(res.questions || []);
      setAiDraftSource(res.source || 'LOCAL_CURATED_BANK');
      setQuizTitle(`Faculty ${aiTopic} Assessment (${aiDifficulty})`);
    } catch (err) {
      alert(err.message);
    }
  };

  const handlePublishAiQuiz = async () => {
    try {
      await api.post('/quizzes/custom', {
        title: quizTitle,
        topic: aiTopic,
        difficulty: aiDifficulty,
        questions: aiDraftQuestions
      });
      setFormMsg(`Published "${quizTitle}" to Student Quiz Arena!`);
      setAiDraftQuestions([]);
    } catch (err) {
      alert(err.message);
    }
  };

  if (!isAuthenticated || (user?.role !== 'TEACHER' && user?.role !== 'ADMIN')) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 text-center rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <Award className="w-10 h-10 mx-auto text-purple-400" />
        <h2 className="text-xl font-bold text-white">Teacher Command Center</h2>
        <p className="text-xs text-slate-400">
          Requires TEACHER or ADMIN access. Use 1-click Teacher login (Prof. Ananya Iyer) to explore!
        </p>
        <button onClick={onOpenAuth} className="w-full py-2.5 rounded-xl text-xs font-bold bg-purple-500 text-white">
          Sign In as Teacher
        </button>
      </div>
    );
  }

  const summary = analytics?.summary || { totalClassrooms: classrooms.length, totalEnrolledStudents: 0, avgClassScore: 0, quizPassRate: 0 };
  const heatmap = analytics?.misconceptionHeatmap || [];
  const pledges = analytics?.pendingPledges || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-purple-400">Instructor Command Center</span>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">
          Classroom Cohorts, Misconception Heatmap & AI Authoring
        </h1>
      </div>

      {formMsg && (
        <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> <span>{formMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetricCard label="Active Classrooms" value={summary.totalClassrooms} unit="Rooms" color="purple" />
        <MetricCard label="Enrolled Students" value={summary.totalEnrolledStudents} unit="Students" color="teal" />
        <MetricCard label="Cohort Avg Score" value={summary.avgClassScore} unit="/ 100" color="cyan" />
        <MetricCard label="Quiz Pass Rate" value={summary.quizPassRate} unit="%" color="emerald" />
      </div>

      {/* Live Misconception Heatmap */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" /> Live Class Misconception & Topic Mastery Heatmap
          </h3>
          <span className="text-xs text-slate-400">Aggregated across enrolled quiz responses</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          {heatmap.map((h) => (
            <div key={h.topic} className={`p-4 rounded-xl border ${h.gapFlag ? 'bg-rose-950/30 border-rose-500/40' : 'bg-slate-950 border-slate-800'}`}>
              <span className="font-mono font-bold text-slate-300 block">{h.topic}</span>
              <div className={`text-2xl font-mono font-extrabold mt-1 ${h.masteryPct === null ? 'text-slate-500' : h.gapFlag ? 'text-rose-400' : 'text-emerald-400'}`}>
                {h.masteryPct !== null ? `${h.masteryPct}%` : 'No Data'}
              </div>
              <span className="text-[11px] text-slate-400">{h.attemptsQuestions} items answered</span>
            </div>
          ))}
        </div>
      </div>

      {/* Classrooms + Challenge Assigner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <form onSubmit={handleCreateRoom} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-purple-400" /> Create Classroom Cohort
            </h3>
            <input type="text" required value={newRoomName} onChange={(e) => setNewRoomName(e.target.value)} placeholder="Classroom Name" className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
            <input type="text" required maxLength={10} value={newRoomCode} onChange={(e) => setNewRoomCode(e.target.value.toUpperCase())} placeholder="PIN (e.g. HYDRO26)" className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg font-mono uppercase text-white" />
            <input type="text" value={newRoomDesc} onChange={(e) => setNewRoomDesc(e.target.value)} placeholder="Description" className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
            <button type="submit" className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold">Publish Classroom</button>
          </form>

          {classrooms.length > 0 && (
            <form onSubmit={handleAssignChallenge} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
              <h3 className="text-sm font-bold text-white">Assign Campaign Chapter</h3>
              <select value={challengeClassroomId} onChange={(e) => setChallengeClassroomId(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white">
                {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
              </select>
              <input type="text" required value={challengeTitle} onChange={(e) => setChallengeTitle(e.target.value)} placeholder="Assignment Title" className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white" />
              <select value={challengeScenario} onChange={(e) => setChallengeScenario(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white">
                <option value="chapter-1-beneath-our-feet">Ch 1: Surya Nagar Basics</option>
                <option value="sunderpur-village">Ch 2: Sunderpur Agriculture</option>
                <option value="neer-city">Ch 3: Neer City Sponge</option>
                <option value="udyog-nagar">Ch 4: Udyog Plume</option>
                <option value="coastal-saurashtra">Ch 7: Coastal Intrusion</option>
              </select>
              <button type="submit" className="w-full py-2 rounded-xl bg-teal-500 text-slate-950 font-bold">Assign to Students</button>
            </form>
          )}
        </div>

        <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-400" /> Active Classrooms & Cohort Reports
          </h3>
          <div className="space-y-3">
            {classrooms.map((cr) => (
              <div key={cr.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-white">{cr.name}</h4>
                    <span className="font-mono text-xs bg-purple-500/15 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded">PIN: {cr.code}</span>
                  </div>
                  <span className="text-xs text-slate-400">
                    Students: {cr._count?.students ?? cr.students?.length ?? 0} • Assigned Challenges: {cr._count?.challenges ?? cr.challenges?.length ?? 0}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    onClick={() => api.downloadClassroomCsv(cr.id, cr.code).catch((e) => alert(e.message))}
                    className="px-3 py-1.5 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 flex items-center gap-1 font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" /> Cohort CSV
                  </button>
                  <button
                    onClick={() => navigator.clipboard.writeText(cr.code)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                  >
                    Copy PIN
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Quiz Draft Generator + Student Real-World Pledge Verification */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 text-xs">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-cyan-400" /> AI-Assisted Quiz Generator (Teacher Review)
          </h3>
          <div className="flex flex-wrap gap-2">
            <select value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white">
              <option value="AQUIFERS">Aquifers & Darcy's Law</option>
              <option value="RECHARGE">Rainwater Harvesting & MAR</option>
              <option value="IRRIGATION">Precision Irrigation</option>
              <option value="POLLUTION">Water Quality & Plumes</option>
              <option value="GOVERNANCE">CGWB & Coastal Law</option>
            </select>
            <select value={aiDifficulty} onChange={(e) => setAiDifficulty(e.target.value)} className="px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white">
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>
            <button type="button" onClick={handleGenerateAiDraft} className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-bold">
              Generate Draft
            </button>
          </div>

          {aiDraftQuestions.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-800">
              {aiDraftSource && (
                <div className="text-[10px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-2.5 py-1 rounded inline-block">
                  Generated by: {aiDraftSource}
                </div>
              )}
              <input type="text" value={quizTitle} onChange={(e) => setQuizTitle(e.target.value)} className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-white font-semibold" />
              {aiDraftQuestions.map((dq, i) => (
                <div key={i} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="font-bold text-white">{i + 1}. {dq.question}</div>
                  <div className="text-emerald-300">Answer: {dq.options[dq.correctOptionIndex]}</div>
                </div>
              ))}
              <button type="button" onClick={handlePublishAiQuiz} className="w-full py-2 rounded-xl bg-teal-500 text-slate-950 font-bold">
                Approve & Publish to Quiz Arena
              </button>
            </div>
          )}
        </div>

        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-emerald-400" /> Student Real-World Conservation Pledges
          </h3>
          <div className="space-y-2.5 max-h-72 overflow-y-auto">
            {pledges.length === 0 ? (
              <p className="text-slate-500">No student pledges logged yet.</p>
            ) : (
              pledges.map((p) => (
                <div key={p.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-white">{p.title}</div>
                    <div className="text-slate-400">By {p.user?.fullName} • {(p.estimatedLitersYear || 0).toLocaleString()} L/yr</div>
                    <p className="text-slate-300 mt-1">{p.reflection}</p>
                  </div>
                  {p.status === 'VERIFIED' ? (
                    <span className="px-2 py-1 rounded bg-emerald-500/15 text-emerald-300 font-bold flex-shrink-0">VERIFIED</span>
                  ) : (
                    <button onClick={() => handleVerifyPledge(p.id)} className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex-shrink-0">
                      Verify Action
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
