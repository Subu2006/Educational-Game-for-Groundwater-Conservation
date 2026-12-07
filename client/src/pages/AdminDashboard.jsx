// client/src/pages/AdminDashboard.jsx
// Admin Governance Console: System Health, User RBAC Administration, Scenario Moderation & Audit Logs
import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import MetricCard from '../components/MetricCard';
import { Shield, Users, Server, Trash2, Activity, CheckCircle2, Download } from 'lucide-react';

export default function AdminDashboard({ onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [scenarios, setScenarios] = useState([]);
  const [msg, setMsg] = useState('');

  async function loadAdmin() {
    if (!isAuthenticated || user?.role !== 'ADMIN') return;
    try {
      const [ov, us, al, sc] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/users'),
        api.get('/admin/audit-logs'),
        api.get('/scenarios/custom')
      ]);
      setOverview(ov);
      setUsers(us.users || []);
      setAuditLogs(al.logs || []);
      setScenarios(sc.items || []);
    } catch (err) {
      console.error('Admin load error:', err);
    }
  }

  useEffect(() => {
    loadAdmin();
  }, [isAuthenticated, user?.role]);

  const handleRoleChange = async (userId, newRole) => {
    try {
      const res = await api.patch(`/admin/users/${userId}/role`, { role: newRole });
      setMsg(res.message);
      loadAdmin();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteScenario = async (id) => {
    try {
      await api.delete(`/admin/scenarios/${id}`);
      setMsg('Custom scenario removed by Admin moderation.');
      loadAdmin();
    } catch (err) {
      alert(err.message);
    }
  };

  if (!isAuthenticated || user?.role !== 'ADMIN') {
    return (
      <div className="max-w-md mx-auto my-16 p-8 text-center rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <Shield className="w-10 h-10 mx-auto text-cyan-400" />
        <h2 className="text-xl font-bold text-white">Platform Admin Governance</h2>
        <p className="text-xs text-slate-400">
          Requires ADMIN role. Sign in with the Admin demo account (Dr. Ramesh Chandra) to inspect platform health, RBAC users, and audit logs.
        </p>
        <button onClick={onOpenAuth} className="w-full py-2.5 rounded-xl text-xs font-bold bg-cyan-500 text-slate-950">
          Sign In as Admin
        </button>
      </div>
    );
  }

  const counts = overview?.counts || {};
  const health = overview?.health || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">Enterprise System Administration</span>
          <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">
            Admin Governance, RBAC &amp; Audit Console
          </h1>
        </div>
        <button
          type="button"
          onClick={() => api.downloadAdminBackup().then(() => setMsg('Full sanitized Gzipped DB backup exported & logged!')).catch((e) => alert(e.message))}
          className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-teal-300 border border-teal-500/30 flex items-center gap-2 self-start"
        >
          <Download className="w-4 h-4" /> Export DB Backup (.json.gz)
        </button>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> <span>{msg}</span>
        </div>
      )}

      {/* System Health & Normalized Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <MetricCard label="Total Users" value={counts.users || 0} unit="Accounts" color="cyan" subtext={`Relational DB: ${health.relationalProvider === 'postgresql' ? 'PostgreSQL' : health.relationalProvider === 'sqlite' ? 'SQLite' : health.relationalDb || 'Connected'}`} />
        <MetricCard label="Simulations &amp; Turns" value={`${counts.gameSessions || 0} / ${counts.simulationTurns || 0}`} unit="" color="teal" subtext={`${counts.sanctuaryRuns || 0} Oasis + ${counts.dropByDropProgressRows || 0} Carver rows`} />
        <MetricCard label="Document Store" value={health.documentStore === 'MONGODB_ATLAS_LIVE' ? 'Atlas Live' : health.documentStore === 'MONGODB_LOCAL_LIVE' ? 'MongoDB' : 'FS-JSON'} unit="" color="emerald" subtext={`${counts.customScenarios || 0} scenarios • ${health.documentStoreDetails?.connected ? 'MongoDB Live' : 'Fallback Store'}`} />
        <MetricCard label="Audit &amp; XP Ledger" value={`${counts.auditLogs || 0} / ${counts.xpTransactions || 0}`} unit="" color="purple" subtext={`${counts.challenges || 0} Challenges • Rooms: ${health.activeSocketRooms || 0}`} />
      </div>

      {/* User Role Management */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-cyan-400" /> User & Role-Based Access Control (RBAC)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Full Name</th>
                <th className="py-2.5 px-3">Email</th>
                <th className="py-2.5 px-3">Score / XP</th>
                <th className="py-2.5 px-3">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 px-3 font-semibold text-white">{u.fullName} (@{u.username})</td>
                  <td className="py-2.5 px-3 text-slate-400">{u.email}</td>
                  <td className="py-2.5 px-3 font-mono text-teal-300">{u.waterConservationScore} • {u.totalXp} XP</td>
                  <td className="py-2.5 px-3">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-xs text-white font-semibold"
                    >
                      <option value="STUDENT">STUDENT</option>
                      <option value="TEACHER">TEACHER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Custom Scenario Moderation + Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Server className="w-4 h-4 text-purple-400" /> Custom Scenario Moderation ({scenarios.length})
          </h3>
          {scenarios.length === 0 ? (
            <p className="text-slate-500">No community-published custom scenarios found.</p>
          ) : (
            scenarios.map((s) => (
              <div key={s._id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <strong className="text-white">{s.title}</strong>
                  <div className="text-slate-400">{s.regionType} • {s.initialWaterTableMbgl} mbgl</div>
                </div>
                <button onClick={() => handleDeleteScenario(s._id)} className="p-1.5 rounded bg-rose-500/15 text-rose-400 hover:bg-rose-500/25">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-teal-400" /> Recent Security & Domain Audit Logs
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <div className="flex justify-between font-mono text-[11px]">
                  <span className="text-teal-300 font-bold">{log.action}</span>
                  <span className="text-slate-500">{new Date(log.createdAt).toLocaleString()}</span>
                </div>
                <div className="text-slate-400 truncate mt-0.5">{log.details}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
