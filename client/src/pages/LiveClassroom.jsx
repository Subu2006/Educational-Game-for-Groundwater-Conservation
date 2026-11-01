// client/src/pages/LiveClassroom.jsx
// Unit III: Real-Time Classroom Multiplayer via Socket.IO
import React, { useState, useEffect } from 'react';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  Radio,
  Send,
  AlertTriangle,
  Award,
  Sparkles,
  Layers,
  CheckCircle2,
  Clock,
  MessageSquare
} from 'lucide-react';

export default function LiveClassroom({ onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();
  const socket = getSocket();

  const [roomCode, setRoomCode] = useState('AQUA42');
  const [joinedRoom, setJoinedRoom] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [communityWaterTable, setCommunityWaterTable] = useState(22.0);
  const [activeCrisis, setActiveCrisis] = useState(null);
  const [crisisCountdown, setCrisisCountdown] = useState(0);

  // Chat message state
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');

  // Quick Decision state for live crisis
  const [submittedLiveScore, setSubmittedLiveScore] = useState(false);

  useEffect(() => {
    // Socket.IO event listeners
    socket.on('room_roster_update', (data) => {
      setParticipants(data.students || []);
      if (data.communityWaterTable) setCommunityWaterTable(data.communityWaterTable);
      if (data.currentCrisis) setActiveCrisis(data.currentCrisis);
    });

    socket.on('live_leaderboard_update', (data) => {
      setParticipants(data.leaderboard || []);
      setCommunityWaterTable(data.communityWaterTable);
    });

    socket.on('crisis_event_broadcast', (data) => {
      setActiveCrisis(data.crisis);
      setCrisisCountdown(data.crisis.timeLimitSeconds || 45);
      setSubmittedLiveScore(false);
    });

    socket.on('classroom_message_broadcast', (msg) => {
      setMessages((prev) => [...prev.slice(-30), msg]);
    });

    return () => {
      socket.off('room_roster_update');
      socket.off('live_leaderboard_update');
      socket.off('crisis_event_broadcast');
      socket.off('classroom_message_broadcast');
    };
  }, [socket]);

  // Countdown timer for live crisis
  useEffect(() => {
    if (crisisCountdown > 0) {
      const timer = setTimeout(() => setCrisisCountdown(crisisCountdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [crisisCountdown]);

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
      userId: user.id
    });

    setJoinedRoom(code);
  };

  const handleTeacherTriggerCrisis = () => {
    socket.emit('trigger_crisis_event', {
      roomCode: joinedRoom,
      crisisType: 'EL_NINO_DEFICIT',
      description: 'ALERT: El Niño emergency! Annual rainfall dropped by 45%. All student watershed managers must enact drought conservation policies immediately!',
      timeLimitSeconds: 45
    });
  };

  const handleStudentSubmitLiveDecision = (allocationType) => {
    let scoreBoost = allocationType === 'CONSERVE' ? 12 : -5;
    let newWaterTable = allocationType === 'CONSERVE' ? Math.max(12, communityWaterTable - 0.8) : communityWaterTable + 1.5;

    socket.emit('submit_live_turn', {
      roomCode: joinedRoom,
      sustainabilityScore: (user?.waterConservationScore || 70) + scoreBoost,
      waterTable: Number(newWaterTable.toFixed(1)),
      stageOfExtraction: allocationType === 'CONSERVE' ? 76.5 : 115.0
    });

    setSubmittedLiveScore(true);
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
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
            Real-Time Multiplayer Cohorts (Socket.IO)
          </span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">
          Classroom Live Sustainability Challenge
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Join your university class or school room. Face synchronized climate shocks and monitor the community water table in real time.
        </p>
      </div>

      {!joinedRoom ? (
        /* Join Room View */
        <div className="max-w-md mx-auto p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Radio className="w-6 h-6 animate-pulse" />
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">Enter Classroom Room PIN</h3>
            <p className="text-xs text-slate-400 mt-1">
              Connect to your instructor’s live session (Default demo PIN: <strong>AQUA42</strong>)
            </p>
          </div>

          <form onSubmit={handleJoinRoom} className="space-y-4">
            <input
              type="text"
              required
              maxLength={10}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="e.g. AQUA42"
              className="w-full text-center tracking-widest font-mono text-xl uppercase font-bold py-3 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:border-teal-500"
            />

            <button
              type="submit"
              className="w-full py-3 rounded-xl text-sm font-bold bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 text-slate-950 shadow-lg shadow-teal-500/20 transition-all hover:scale-105"
            >
              Connect to Live Session
            </button>
          </form>

          <p className="text-[11px] text-slate-500">
            Powered by WebSockets / Socket.IO with sub-100ms synchronized broadcast latency.
          </p>
        </div>
      ) : (
        /* Inside Connected Live Room */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Stage & Leaderboard (2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Top Room Status Bar */}
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 font-bold text-teal-400 font-mono bg-teal-500/10 px-2.5 py-1 rounded-lg border border-teal-500/20">
                  <Radio className="w-3.5 h-3.5 animate-pulse" /> ROOM: {joinedRoom}
                </span>
                <span className="text-slate-300 font-medium">
                  {participants.length} Active Participants
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-slate-400">
                  Avg Community Water Table: <strong className="text-white font-mono">{communityWaterTable} mbgl</strong>
                </span>
                {user?.role === 'TEACHER' && (
                  <button
                    onClick={handleTeacherTriggerCrisis}
                    className="px-3 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold transition-colors"
                  >
                    ⚡ Broadcast Crisis Shock
                  </button>
                )}
              </div>
            </div>

            {/* Active Climate Crisis Event Banner */}
            {activeCrisis && (
              <div className="p-5 rounded-2xl bg-gradient-to-r from-rose-950/40 to-slate-900 border border-rose-500/50 shadow-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-rose-400 bg-rose-500/15 border border-rose-500/30 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    <AlertTriangle className="w-3.5 h-3.5 animate-bounce" /> Synchronized Climate Crisis
                  </span>
                  <span className="font-mono text-sm font-bold text-amber-400 flex items-center gap-1">
                    <Clock className="w-4 h-4" /> {crisisCountdown}s Remaining
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
                  {activeCrisis.description}
                </p>

                {/* Live Decision Buttons for Students */}
                {!submittedLiveScore ? (
                  <div className="pt-2 flex flex-wrap gap-2">
                    <button
                      onClick={() => handleStudentSubmitLiveDecision('CONSERVE')}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-teal-500 text-slate-950 hover:bg-teal-400 transition-all shadow-md"
                    >
                      Enact Check Dams + Millets (+12 Score)
                    </button>
                    <button
                      onClick={() => handleStudentSubmitLiveDecision('INTENSIFY')}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-rose-300 hover:bg-slate-700 transition-all border border-rose-500/30"
                    >
                      Increase Pumping for Crops (-5 Score)
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-teal-400 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Turn decision submitted to instructor! Leaderboard updating...
                  </div>
                )}
              </div>
            )}

            {/* Live Synchronized Leaderboard Table */}
            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" />
                  Live Cohort Leaderboard
                </h3>
                <span className="text-[11px] text-slate-400 font-mono">Updates automatically via WebSockets</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Rank</th>
                      <th className="py-2.5 px-3">Student</th>
                      <th className="py-2.5 px-3">Water Table</th>
                      <th className="py-2.5 px-3">Sustainability Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {participants.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-slate-500">
                          Waiting for classmates to join room {joinedRoom}...
                        </td>
                      </tr>
                    ) : (
                      participants.map((student, idx) => (
                        <tr key={student.userId || idx} className="hover:bg-slate-800/40">
                          <td className="py-3 px-3 font-mono font-bold text-slate-300">
                            #{idx + 1}
                          </td>
                          <td className="py-3 px-3 font-semibold text-white">
                            {student.username}
                          </td>
                          <td className="py-3 px-3 font-mono text-teal-300">
                            {student.waterTable || 22.0} mbgl
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-mono font-bold text-amber-400">
                              {student.sustainabilityScore || 70}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column: Live Chat & Discussion */}
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between h-[520px]">
            <div>
              <div className="flex items-center gap-2 pb-3 border-b border-slate-800 text-xs font-bold text-white">
                <MessageSquare className="w-4 h-4 text-teal-400" />
                Live Classroom Communication
              </div>

              <div className="mt-3 space-y-2.5 overflow-y-auto max-h-[380px] pr-1 text-xs">
                {messages.length === 0 ? (
                  <p className="text-slate-500 text-center pt-8">No messages yet. Send a message to your cohort!</p>
                ) : (
                  messages.map((m, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80">
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <strong className={m.role === 'TEACHER' ? 'text-purple-400' : 'text-teal-400'}>{m.sender}</strong>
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
                placeholder="Type strategy message..."
                className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-teal-500"
              />
              <button
                type="submit"
                className="p-2 rounded-lg bg-teal-500 text-slate-950 hover:bg-teal-400 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
