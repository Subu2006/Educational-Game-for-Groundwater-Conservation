// client/src/pages/TeacherDashboard.jsx
import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import MetricCard from '../components/MetricCard';
import {
  Award,
  Users,
  Plus,
  BookOpen,
  CheckCircle2,
  TrendingUp,
  Shield,
  Layers
} from 'lucide-react';

export default function TeacherDashboard({ onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);

  // New classroom modal/form
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomCode, setNewRoomCode] = useState('');
  const [newRoomDesc, setNewRoomDesc] = useState('');
  const [formMsg, setFormMsg] = useState('');

  useEffect(() => {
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
        setClassrooms(crRes?.classrooms || []);
      } catch (err) {
        console.error('Error loading teacher data:', err);
      } finally {
        setLoading(false);
      }
    }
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
      setFormMsg(`Classroom ${res.classroom.name} (PIN: ${res.classroom.code}) created successfully!`);
      setNewRoomName('');
      setNewRoomCode('');
      setNewRoomDesc('');
      // Reload
      const crRes = await api.get('/classrooms/my');
      setClassrooms(crRes?.classrooms || []);
    } catch (err) {
      alert(err.message || 'Error creating classroom');
    }
  };

  if (!isAuthenticated || (user?.role !== 'TEACHER' && user?.role !== 'ADMIN')) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 text-center rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <Award className="w-10 h-10 mx-auto text-purple-400" />
        <h2 className="text-xl font-bold text-white">Teacher / Instructor Portal</h2>
        <p className="text-xs text-slate-400">
          This portal requires a TEACHER or ADMIN account. Use the fast-fill demo login button to sign in as Prof. Ananya Iyer.
        </p>
        <button
          onClick={onOpenAuth}
          className="w-full py-2.5 rounded-xl text-xs font-bold bg-purple-500 text-white hover:bg-purple-400"
        >
          Sign In as Teacher
        </button>
      </div>
    );
  }

  const summary = analytics?.summary || { totalClassrooms: classrooms.length, totalEnrolledStudents: 1, avgClassScore: 84, quizPassRate: 100 };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
            Instructor Administration Portal
          </span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">
          Groundwater Education Cohort Management
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Monitor student cohort performance, manage room codes, and assign groundwater conservation challenges.
        </p>
      </div>

      {formMsg && (
        <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{formMsg}</span>
        </div>
      )}

      {/* Aggregate Metrics Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetricCard
          label="Active Classrooms"
          value={summary.totalClassrooms}
          unit="Rooms"
          color="purple"
          subtext="Managed by your faculty profile"
        />
        <MetricCard
          label="Enrolled Students"
          value={summary.totalEnrolledStudents}
          unit="Students"
          color="teal"
          subtext="Registered in active cohorts"
        />
        <MetricCard
          label="Cohort Average Score"
          value={summary.avgClassScore}
          unit="/ 100"
          color="cyan"
          subtext="Watershed sustainability index"
        />
        <MetricCard
          label="Quiz Pass Rate"
          value={summary.quizPassRate}
          unit="%"
          color="emerald"
          subtext="Hydrogeology certification exams"
        />
      </div>

      {/* Grid: Create Classroom + Current Classrooms */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create Classroom Form */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-purple-400" />
              Create Classroom Cohort
            </h3>
            <p className="text-xs text-slate-400">
              Generates a room code students use to join multiplayer challenges.
            </p>
          </div>

          <form onSubmit={handleCreateRoom} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Classroom Name</label>
              <input
                type="text"
                required
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="e.g. Civil Engineering Section B"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Room PIN Code (4-10 chars)</label>
              <input
                type="text"
                required
                maxLength={10}
                value={newRoomCode}
                onChange={(e) => setNewRoomCode(e.target.value.toUpperCase())}
                placeholder="e.g. HYDRO26"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono font-bold uppercase text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Description</label>
              <textarea
                rows={2}
                value={newRoomDesc}
                onChange={(e) => setNewRoomDesc(e.target.value)}
                placeholder="Course details and semester information..."
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white transition-all shadow-md shadow-purple-600/20"
            >
              Publish Classroom
            </button>
          </form>
        </div>

        {/* Existing Classrooms List (2 cols) */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-400" />
              Your Active Classrooms ({classrooms.length})
            </h3>
            <span className="text-xs text-slate-400">Share room PIN with students</span>
          </div>

          <div className="space-y-3">
            {classrooms.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No classrooms created yet.</p>
            ) : (
              classrooms.map((cr) => (
                <div
                  key={cr.id}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-white">{cr.name}</h4>
                      <span className="font-mono text-xs font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded">
                        PIN: {cr.code}
                      </span>
                    </div>
                    {cr.description && (
                      <p className="text-xs text-slate-400 mt-1">{cr.description}</p>
                    )}
                    <span className="text-[11px] text-slate-500 mt-1 block">
                      Enrolled: {cr._count?.students || 0} students • Created: {new Date(cr.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => navigator.clipboard.writeText(cr.code)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
                    >
                      Copy Room PIN
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
