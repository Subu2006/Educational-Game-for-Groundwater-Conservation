// client/src/pages/LiveClassroom.jsx
// Unit III: Real-Time Shared Basin Co-Op Multiplayer & Classroom Crisis Arena (Socket.IO)
import React, { useState, useEffect } from 'react';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import {
  Radio,
  Send,
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  Users
} from 'lucide-react';

const STAKEHOLDER_ROLES = [
  { id: 'FARMER', label: 'Farmer (Harit Belt)', desc: 'Manages crop choice & drip irrigation' },
  { id: 'MAYOR', label: 'City Mayor (Neer Town)', desc: 'Oversees rooftop RWH & leak repair' },
  { id: 'INDUSTRIALIST', label: 'Plant Director (Udyog)', desc: 'Balances ZLD effluent treatment' },
  { id: 'HYDROLOGIST', label: 'Hydrologist (Basin)', desc: 'Leads check dams & recharge shafts' }
];

export default function LiveClassroom({ onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();
  const socket = getSocket();

  const [roomCode, setRoomCode] = useState('AQUA42');
  const [stakeholderRole, setStakeholderRole] = useState('HYDROLOGIST');
  const [joinedRoom, setJoinedRoom] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [roundNumber, setRoundNumber] = useState(1);
  const [paused, setPaused] = useState(false);
  const [communityWaterTable, setCommunityWaterTable] = useState(22.0);
  const [communityTds, setCommunityTds] = useState(480);
  const [communitySoe, setCommunitySoe] = useState(92.0);
  const [activeCrisis, setActiveCrisis] = useState(null);
  const [crisisCountdown, setCrisisCountdown] = useState(0);
  const [lastActionBanner, setLastActionBanner] = useState('');

  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [submittedRound, setSubmittedRound] = useState(false);

  useEffect(() => {
    socket.on('room_roster_update', (data) => {
      setParticipants(data.students || []);
      if (data.roundNumber) setRoundNumber(data.roundNumber);
      setPaused(Boolean(data.paused));
      if (data.communityWaterTable) setCommunityWaterTable(data.communityWaterTable);
      if (data.communityTds) setCommunityTds(data.communityTds);
      if (data.communitySoe) setCommunitySoe(data.communitySoe);
      if (data.currentCrisis) setActiveCrisis(data.currentCrisis);
    });

    socket.on('live_leaderboard_update', (data) => {
      setParticipants(data.leaderboard || []);
      if (data.roundNumber) setRoundNumber(data.roundNumber);
      if (data.communityWaterTable) setCommunityWaterTable(data.communityWaterTable);
      if (data.communityTds) setCommunityTds(data.communityTds);
      if (data.communitySoe) setCommunitySoe(data.communitySoe);
      if (data.lastActionEvent) {
        setLastActionBanner(
          `${data.lastActionEvent.username} (${data.lastActionEvent.stakeholderRole}) executed ${data.lastActionEvent.action.replace(/_/g, ' ')} (Net Basin Storage ${data.lastActionEvent.netStorageMcm >= 0 ? '+' : ''}${data.lastActionEvent.netStorageMcm} MCM)`
        );
      }
    });

    socket.on('crisis_event_broadcast', (data) => {
      setActiveCrisis(data.crisis);
      if (data.roundNumber) setRoundNumber(data.roundNumber);
      if (data.communityWaterTable) setCommunityWaterTable(data.communityWaterTable);
      if (data.communityTds) setCommunityTds(data.communityTds);
      setCrisisCountdown(data.crisis.timeLimitSeconds || 45);
      setSubmittedRound(false);
    });

    socket.on('room_pause_state', (data) => {
      setPaused(Boolean(data.paused));
    });

    socket.on('classroom_message_broadcast', (msg) => {
      setMessages((prev) => [...prev.slice(-30), msg]);
    });

    return () => {
      socket.off('room_roster_update');
      socket.off('live_leaderboard_update');
      socket.off('crisis_event_broadcast');
      socket.off('room_pause_state');
      socket.off('classroom_message_broadcast');
    };
  }, [socket]);

  useEffect(() => {
    if (crisisCountdown > 0 && !paused) {
      const timer = setTimeout(() => setCrisisCountdown(crisisCountdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [crisisCountdown, paused]);

  const handleJoinRoom = (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    const code = roomCode.toUpperCase().trim();
    socket.emit('join_room', {
      roomCode: code,
      username: user.fullName || user.username,
      role: user.role,
      userId: user.id,
      stakeholderRole
    });
    setJoinedRoom(code);
  };

  const handleTeacherTriggerCrisis = (type = 'EL_NINO_DEFICIT') => {
    const descMap = {
      EL_NINO_DEFICIT: 'EL NIÑO EMERGENCY: Rainfall dropped 45%! Cooperate across roles to prevent the shared basin table from sinking past 35 mbgl!',
      INDUSTRIAL_SPILL: 'CHEMICAL PLUME ALERT: Upstream industrial surge raised TDS! Enact ZLD & MAR recharge immediately!',
      URBAN_CLOUDBURST: 'URBAN CLOUDBURST SHOCK: Extreme 140mm monsoon storm! Deploy Check Dams & Permeable Pavers now to capture runoff!',
      CHEMICAL_SPILL: 'HAZARDOUS SOLVENT LEACHATE: Acute groundwater TDS spike (+140 mg/L)! Prioritize ZLD treatment immediately!'
    };
    socket.emit('trigger_crisis_event', {
      roomCode: joinedRoom,
      crisisType: type,
      description: descMap[type] || descMap.EL_NINO_DEFICIT,
      timeLimitSeconds: 45
    });
  };

  const handleTogglePause = () => {
    socket.emit('toggle_room_pause', { roomCode: joinedRoom, paused: !paused });
  };

  const handleSharedAction = (action) => {
    if (paused) return;
    socket.emit('submit_shared_basin_action', {
      roomCode: joinedRoom,
      action,
      stakeholderRole
    });
    setSubmittedRound(true);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !joinedRoom) return;
    socket.emit('send_classroom_message', {
      roomCode: joinedRoom,
      message: chatInput.trim()
    });
    setChatInput('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
            Real-Time Shared Basin Co-Op Arena (Socket.IO)
          </span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">
          Shared Basin Multiplayer & Classroom Arena
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Collaborate as Farmers, Mayors, Industrialists & Hydrologists drawing from ONE authoritative shared aquifer on the server.
        </p>
      </div>

      {!joinedRoom ? (
        <div className="max-w-lg mx-auto p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-5">
          <div className="text-center">
            <div className="w-12 h-12 mx-auto rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-3">
              <Radio className="w-6 h-6 animate-pulse" />
            </div>
            <h3 className="text-lg font-bold text-white">Join Shared Basin Classroom</h3>
            <p className="text-xs text-slate-400 mt-1">Default Demo Room PIN: <strong>AQUA42</strong></p>
          </div>

          <form onSubmit={handleJoinRoom} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Room PIN</label>
              <input
                type="text"
                required
                maxLength={10}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                className="w-full text-center tracking-widest font-mono text-xl uppercase font-bold py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
              />
            </div>

            {user?.role !== 'TEACHER' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Choose Your Stakeholder Role</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {STAKEHOLDER_ROLES.map((r) => (
                    <button
                      type="button"
                      key={r.id}
                      onClick={() => setStakeholderRole(r.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        stakeholderRole === r.id
                          ? 'bg-teal-500/15 border-teal-500 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-bold text-teal-300">{r.label}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{r.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl text-sm font-bold bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950 shadow-lg"
            >
              Connect to Shared Basin Session
            </button>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {/* Shared Basin Status Header */}
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-1.5 font-bold text-teal-400 font-mono bg-teal-500/10 px-2.5 py-1 rounded-lg border border-teal-500/20">
                  <Radio className="w-3.5 h-3.5 animate-pulse" /> {joinedRoom} • Round {roundNumber}
                </span>
                <span className="text-slate-300 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-indigo-400" /> {participants.length} Stewards
                </span>
                {paused && (
                  <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded font-bold">
                    PAUSED FOR DISCUSSION
                  </span>
                )}
              </div>

              {(user?.role === 'TEACHER' || user?.role === 'ADMIN') && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleTogglePause}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1 font-semibold"
                  >
                    {paused ? <PlayCircle className="w-3.5 h-3.5 text-emerald-400" /> : <PauseCircle className="w-3.5 h-3.5 text-amber-400" />}
                    {paused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    onClick={() => handleTeacherTriggerCrisis('EL_NINO_DEFICIT')}
                    className="px-3 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold"
                  >
                    ⚡ Drought Shock
                  </button>
                  <button
                    onClick={() => handleTeacherTriggerCrisis('URBAN_CLOUDBURST')}
                    className="px-3 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold"
                  >
                    🌧️ Cloudburst
                  </button>
                  <button
                    onClick={() => handleTeacherTriggerCrisis('CHEMICAL_SPILL')}
                    className="px-3 py-1 rounded-lg bg-purple-500 hover:bg-purple-400 text-white font-bold"
                  >
                    🧪 Chemical Spill
                  </button>
                </div>
              )}
            </div>

            {/* Live Shared Aquifer Gauges */}
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400">Shared Water Table</span>
                <div className="text-2xl font-mono font-bold text-teal-400 mt-1">{communityWaterTable} mbgl</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400">Shared Stage of Extraction</span>
                <div className={`text-2xl font-mono font-bold mt-1 ${communitySoe > 100 ? 'text-rose-400' : 'text-cyan-400'}`}>
                  {communitySoe}%
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400">Shared Aquifer TDS</span>
                <div className={`text-2xl font-mono font-bold mt-1 ${communityTds > 650 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {communityTds} mg/L
                </div>
              </div>
            </div>

            {lastActionBanner && (
              <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/30 text-xs text-cyan-200">
                <strong>Basin Update:</strong> {lastActionBanner}
              </div>
            )}

            {/* Stakeholder Action Console + Crisis Banner */}
            <div className={`p-5 rounded-2xl border space-y-4 ${activeCrisis ? 'bg-gradient-to-r from-rose-950/30 to-slate-900 border-rose-500/40' : 'bg-slate-900 border-slate-800'}`}>
              {activeCrisis ? (
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-bold text-rose-400 uppercase">
                    <AlertTriangle className="w-4 h-4 animate-bounce" /> {activeCrisis.crisisType.replace(/_/g, ' ')}
                  </span>
                  <span className="font-mono text-amber-400 font-bold flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {crisisCountdown}s
                  </span>
                </div>
              ) : (
                <div className="text-xs font-bold text-teal-400 uppercase">Shared Basin Co-Op Decision Console</div>
              )}

              <p className="text-xs sm:text-sm text-slate-200">
                {activeCrisis?.description || 'Choose your stakeholder policy this round. Every player’s pumping or conservation choice immediately shifts the shared community aquifer.'}
              </p>

              {user?.role !== 'TEACHER' && (
                !submittedRound ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <button
                      disabled={paused}
                      onClick={() => handleSharedAction('CONSERVE_MAR')}
                      className="p-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-left disabled:opacity-40"
                    >
                      Build Check Dams & RWH (+Recharge, +14 pts)
                    </button>
                    <button
                      disabled={paused}
                      onClick={() => handleSharedAction('DRIP_EFFICIENT')}
                      className="p-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 font-bold text-left disabled:opacity-40"
                    >
                      Deploy Drip & Millets (-Extraction, +12 pts)
                    </button>
                    <button
                      disabled={paused}
                      onClick={() => handleSharedAction('ZLD_TREATMENT')}
                      className="p-3 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-500/40 font-bold text-left disabled:opacity-40"
                    >
                      Enforce ZLD Effluent (-65 TDS, +15 pts)
                    </button>
                    <button
                      disabled={paused}
                      onClick={() => handleSharedAction('OVER_PUMP')}
                      className="p-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-semibold text-left disabled:opacity-40"
                    >
                      Over-Pump Short-Term Profit (Hurts Basin!)
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-xs text-teal-300 bg-teal-950/30 p-3 rounded-xl border border-teal-500/30">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <CheckCircle2 className="w-4 h-4" /> Decision recorded on server! Waiting for next crisis/round or submit another adjustment.
                    </span>
                    <button onClick={() => setSubmittedRound(false)} className="underline font-bold">
                      New Action
                    </button>
                  </div>
                )
              )}
            </div>

            {/* Live Leaderboard */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" /> Live Basin Stewards Leaderboard
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2 px-3">Rank</th>
                      <th className="py-2 px-3">Steward</th>
                      <th className="py-2 px-3">Role</th>
                      <th className="py-2 px-3">Last Action</th>
                      <th className="py-2 px-3">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {participants.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-500">
                          Waiting for students to join {joinedRoom}...
                        </td>
                      </tr>
                    ) : (
                      participants.map((st, idx) => (
                        <tr key={st.userId || idx} className="hover:bg-slate-800/40">
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-300">#{idx + 1}</td>
                          <td className="py-2.5 px-3 font-semibold text-white">{st.username}</td>
                          <td className="py-2.5 px-3 text-cyan-300 font-mono text-[11px]">{st.stakeholderRole || 'STEWARD'}</td>
                          <td className="py-2.5 px-3 text-slate-400">{st.lastAction ? st.lastAction.replace(/_/g, ' ') : 'Ready'}</td>
                          <td className="py-2.5 px-3 font-mono font-bold text-amber-400">{st.sustainabilityScore}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Live Classroom Chat */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between h-[560px]">
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-800 text-xs font-bold text-white">
                <MessageSquare className="w-4 h-4 text-teal-400" /> Basin Strategy Negotiation Chat
              </div>
              <div className="mt-3 space-y-2.5 overflow-y-auto flex-1 pr-1 text-xs">
                {messages.length === 0 ? (
                  <p className="text-slate-500 text-center pt-10">Coordinate pumping & recharge strategy with your cohort!</p>
                ) : (
                  messages.map((m, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80">
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <strong className={m.role === 'TEACHER' ? 'text-purple-400' : 'text-teal-400'}>
                          {m.sender} ({m.stakeholderRole || m.role})
                        </strong>
                        <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="text-slate-200 mt-1">{m.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
            <form onSubmit={handleSendMessage} className="pt-3 border-t border-slate-800 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Negotiate basin quotas..."
                className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white"
              />
              <button type="submit" className="p-2 rounded-lg bg-teal-500 text-slate-950 hover:bg-teal-400">
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
