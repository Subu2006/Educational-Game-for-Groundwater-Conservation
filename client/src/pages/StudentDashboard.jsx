// client/src/pages/StudentDashboard.jsx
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
  HelpCircle,
  TrendingUp,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  ArrowRight
} from 'lucide-react';

export default function StudentDashboard({ onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      if (!isAuthenticated) {
        setLoading(false);
        return;
      }
      try {
        const res = await api.get('/analytics/dashboard');
        setData(res);
      } catch (err) {
        console.error('Error loading dashboard:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 text-center rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <User className="w-10 h-10 mx-auto text-teal-400" />
        <h2 className="text-xl font-bold text-white">Student Dashboard Access</h2>
        <p className="text-xs text-slate-400">
          Sign in to view your personalized groundwater competency radar, simulation history, and earned badges.
        </p>
        <button
          onClick={onOpenAuth}
          className="w-full py-2.5 rounded-xl text-xs font-bold bg-teal-500 text-slate-950 hover:bg-teal-400"
        >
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
  const achievements = data?.achievements || [];
  const recentSessions = data?.recentSessions || [];
  const recommendations = data?.recommendations || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Profile Header */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4 text-center sm:text-left">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-teal-500 to-cyan-400 p-0.5 shadow-lg shadow-teal-500/20 flex-shrink-0">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-2xl font-bold text-teal-300">
              {user?.fullName?.charAt(0) || 'A'}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h1 className="text-2xl font-bold text-white tracking-tight">{user?.fullName}</h1>
              <span className="text-[10px] font-bold bg-teal-500/10 text-teal-400 border border-teal-500/30 px-2 py-0.5 rounded uppercase">
                {user?.role}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">{user?.email} • Username: @{user?.username}</p>
          </div>
        </div>

        {/* Level and XP progress bar */}
        <div className="w-full sm:w-64 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
          <div className="flex justify-between text-xs font-semibold mb-1">
            <span className="text-teal-400">Level {stats.level || 1} Commissioner</span>
            <span className="text-slate-400 font-mono">{stats.totalXp || 0} XP</span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-teal-400 to-cyan-400 rounded-full"
              style={{ width: `${Math.min(100, ((stats.totalXp || 0) % 200) / 2)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Stats Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetricCard
          label="Water Conservation Score"
          value={stats.waterConservationScore || 50}
          unit="/ 100"
          color="teal"
          subtext="Watershed stewardship index"
        />
        <MetricCard
          label="Simulations Played"
          value={stats.totalGames || 0}
          unit="Basins"
          color="cyan"
          subtext={`${stats.gamesWon || 0} successfully restored`}
        />
        <MetricCard
          label="Average Sustainability"
          value={stats.avgSustainability || 70}
          unit="%"
          color="emerald"
          subtext="Across all 12-season turns"
        />
        <MetricCard
          label="Quiz Assessments"
          value={stats.quizAttemptsCount || 0}
          unit="Completed"
          color="amber"
          subtext="Hydrology knowledge checks"
        />
      </div>

      {/* Center Grid: Competency Radar & Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Competency Radar Visualizer (SVG) */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-teal-400" />
              5-Dimension Groundwater Competency
            </h3>
            <span className="text-xs text-slate-400">Actual Performance Data</span>
          </div>

          <div className="space-y-3 pt-2">
            {radar.map((item, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300 font-medium">{item.subject}</span>
                  <span className="font-mono font-bold text-teal-400">{item.value}%</span>
                </div>
                <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-teal-500 to-cyan-400 rounded-full transition-all duration-700"
                    style={{ width: `${item.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Personalized Recommendations */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-amber-400 mb-2">
              <Lightbulb className="w-5 h-5" />
              <h3 className="text-base font-bold text-white">AquaMentor Recommendations</h3>
            </div>
            <p className="text-xs text-slate-400">
              Personalized guidance dynamically generated from your quiz answers and simulation choices.
            </p>

            <div className="mt-4 space-y-2.5">
              {recommendations.map((tip, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 leading-relaxed flex items-start gap-2.5"
                >
                  <Sparkles className="w-4 h-4 text-teal-400 flex-shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-between items-center text-xs">
            <span className="text-slate-400">Want live tutoring?</span>
            <Link
              to="/ai-advisor"
              className="text-teal-400 font-bold hover:text-teal-300 flex items-center gap-1"
            >
              Open AquaMentor AI <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Earned Badges Showcase */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            Earned Achievements & Badges ({achievements.length})
          </h3>
          <span className="text-xs text-slate-400">Unlocked through sustainable gameplay</span>
        </div>

        {achievements.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">No badges earned yet. Complete your first recharge policy in the simulator to earn a badge!</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/90 flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 flex-shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white leading-tight">{ach.title}</h4>
                  <span className="text-[10px] text-amber-400 font-mono">+{ach.xpReward} XP</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Simulation History Table */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Layers className="w-5 h-5 text-cyan-400" />
          Recent Watershed Simulations
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Mode</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Final Table</th>
                <th className="py-2.5 px-3">Sustainability</th>
                <th className="py-2.5 px-3">Turns</th>
                <th className="py-2.5 px-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {recentSessions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    No simulation history found. Launch a simulator game to record your first run!
                  </td>
                </tr>
              ) : (
                recentSessions.map((session) => (
                  <tr key={session.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-3 font-semibold text-white">{session.mode}</td>
                    <td className="py-3 px-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        session.status === 'WON'
                          ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                          : session.status === 'IN_PROGRESS'
                          ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                          : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                      }`}>
                        {session.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-teal-300">{session.currentWaterTable} mbgl</td>
                    <td className="py-3 px-3 font-mono font-bold text-amber-400">{session.sustainabilityScore}</td>
                    <td className="py-3 px-3 text-slate-400">{session.currentTurn} / {session.maxTurns}</td>
                    <td className="py-3 px-3 text-slate-500">{new Date(session.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
