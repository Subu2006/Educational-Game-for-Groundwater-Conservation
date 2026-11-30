// server/services/socketService.js
// Unit III: Authoritative Real-Time Shared Basin Multiplayer & Classroom Challenges via Socket.IO
const { SimulationEngine } = require('./simulationEngine');

const activeRooms = new Map();

function createDefaultRoom(code, teacherSocketId = null) {
  return {
    roomCode: code,
    teacherSocketId,
    students: new Map(),
    roundNumber: 1,
    paused: false,
    communityWaterTable: 22.0,
    communityTds: 480,
    communitySoe: 92.0,
    currentCrisis: null,
    roundActions: new Map() // socketId -> decision
  };
}

function initializeSocketIO(io) {
  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    // 1. Join Classroom / Shared Basin Room
    socket.on('join_room', ({ roomCode, username, role, userId, stakeholderRole = 'HYDROLOGIST' }) => {
      const code = (roomCode || '').toUpperCase().trim();
      if (!code) return;

      socket.join(code);
      socket.data = { roomCode: code, username, role, userId, stakeholderRole };

      if (!activeRooms.has(code)) {
        activeRooms.set(code, createDefaultRoom(code, role === 'TEACHER' || role === 'ADMIN' ? socket.id : null));
      }

      const room = activeRooms.get(code);
      if (role === 'TEACHER' || role === 'ADMIN') {
        room.teacherSocketId = socket.id;
      } else {
        room.students.set(socket.id, {
          userId,
          username,
          stakeholderRole,
          sustainabilityScore: 70,
          waterTable: room.communityWaterTable,
          stageOfExtraction: room.communitySoe,
          lastAction: null
        });
      }

      const studentList = Array.from(room.students.values());
      io.to(code).emit('room_roster_update', {
        roomCode: code,
        participantCount: studentList.length,
        students: studentList,
        roundNumber: room.roundNumber,
        paused: room.paused,
        communityWaterTable: room.communityWaterTable,
        communityTds: room.communityTds,
        communitySoe: room.communitySoe,
        currentCrisis: room.currentCrisis
      });
    });

    // 2. Shared Basin Authoritative Action Submission
    socket.on('submit_shared_basin_action', ({ roomCode, action, stakeholderRole }) => {
      const code = (roomCode || socket.data?.roomCode || '').toUpperCase();
      const room = activeRooms.get(code);
      if (!room || room.paused || !room.students.has(socket.id)) return;

      const student = room.students.get(socket.id);
      if (stakeholderRole) student.stakeholderRole = stakeholderRole;
      student.lastAction = action;

      room.roundActions.set(socket.id, {
        socketId: socket.id,
        userId: student.userId,
        username: student.username,
        stakeholderRole: student.stakeholderRole,
        action
      });

      // Resolve authoritative round immediately if solo/active or when all connected students submitted
      const outcome = SimulationEngine.executeSharedBasinRound(room, [room.roundActions.get(socket.id)]);
      room.communityWaterTable = outcome.communityWaterTable;
      room.communityTds = outcome.communityTds;
      room.communitySoe = outcome.communitySoe;

      const resItem = outcome.playerResults[0];
      if (resItem) {
        student.sustainabilityScore = Math.max(0, Math.min(100, student.sustainabilityScore + resItem.scoreChange));
        student.waterTable = room.communityWaterTable;
        student.stageOfExtraction = room.communitySoe;
      }

      const allStudents = Array.from(room.students.values());
      const rankedLeaderboard = [...allStudents].sort((a, b) => b.sustainabilityScore - a.sustainabilityScore);

      io.to(code).emit('live_leaderboard_update', {
        roomCode: code,
        roundNumber: room.roundNumber,
        leaderboard: rankedLeaderboard,
        communityWaterTable: room.communityWaterTable,
        communityTds: room.communityTds,
        communitySoe: room.communitySoe,
        lastActionEvent: {
          username: student.username,
          stakeholderRole: student.stakeholderRole,
          action,
          netStorageMcm: outcome.netStorageMcm
        }
      });
    });

    // 3. Backward-compatible live turn handler (clamped server-side)
    socket.on('submit_live_turn', ({ roomCode, sustainabilityScore, waterTable, stageOfExtraction }) => {
      const code = (roomCode || socket.data?.roomCode || '').toUpperCase();
      const room = activeRooms.get(code);
      if (!room || room.paused || !room.students.has(socket.id)) return;

      const student = room.students.get(socket.id);
      student.sustainabilityScore = Math.max(0, Math.min(100, Number(sustainabilityScore) || 70));
      student.waterTable = Math.max(3, Math.min(48, Number(waterTable) || room.communityWaterTable));
      student.stageOfExtraction = Math.max(30, Math.min(180, Number(stageOfExtraction) || room.communitySoe));

      const allStudents = Array.from(room.students.values());
      const avgWaterTable = Number(
        (allStudents.reduce((acc, s) => acc + s.waterTable, 0) / Math.max(1, allStudents.length)).toFixed(1)
      );
      room.communityWaterTable = avgWaterTable;

      const rankedLeaderboard = [...allStudents].sort((a, b) => b.sustainabilityScore - a.sustainabilityScore);

      io.to(code).emit('live_leaderboard_update', {
        roomCode: code,
        roundNumber: room.roundNumber,
        leaderboard: rankedLeaderboard,
        communityWaterTable: avgWaterTable,
        communityTds: room.communityTds,
        communitySoe: room.communitySoe
      });
    });

    // 4. Teacher Triggers Synchronized Climate Crisis Event
    socket.on('trigger_crisis_event', ({ roomCode, crisisType, description, timeLimitSeconds }) => {
      const code = (roomCode || socket.data?.roomCode || '').toUpperCase();
      const room = activeRooms.get(code);

      if (room && (socket.data?.role === 'TEACHER' || socket.data?.role === 'ADMIN')) {
        room.roundNumber += 1;
        room.roundActions.clear();

        if (crisisType === 'CHEMICAL_SPILL' || crisisType === 'INDUSTRIAL_SPILL') {
          room.communityTds = Math.min(2500, Math.round((room.communityTds || 480) + 140));
        } else if (crisisType === 'EL_NINO_DEFICIT' || crisisType === 'DROUGHT') {
          room.communityWaterTable = Number(Math.min(46, (room.communityWaterTable || 22) + 1.2).toFixed(2));
        } else if (crisisType === 'URBAN_CLOUDBURST') {
          room.communityWaterTable = Number(Math.max(4, (room.communityWaterTable || 22) - 0.6).toFixed(2));
        }

        room.currentCrisis = {
          crisisType,
          description,
          timeLimitSeconds: timeLimitSeconds || 45,
          timestamp: new Date()
        };

        io.to(code).emit('crisis_event_broadcast', {
          roomCode: code,
          roundNumber: room.roundNumber,
          crisis: room.currentCrisis,
          communityWaterTable: room.communityWaterTable,
          communityTds: room.communityTds
        });
      }
    });

    // 5. Teacher Pause/Resume Simulation for Class Discussion
    socket.on('toggle_room_pause', ({ roomCode, paused }) => {
      const code = (roomCode || socket.data?.roomCode || '').toUpperCase();
      const room = activeRooms.get(code);
      if (room && (socket.data?.role === 'TEACHER' || socket.data?.role === 'ADMIN')) {
        room.paused = Boolean(paused);
        io.to(code).emit('room_pause_state', { roomCode: code, paused: room.paused });
      }
    });

    // 6. Live Classroom Chat
    socket.on('send_classroom_message', ({ roomCode, message }) => {
      const code = (roomCode || socket.data?.roomCode || '').toUpperCase();
      if (code && socket.data?.username && message) {
        io.to(code).emit('classroom_message_broadcast', {
          sender: socket.data.username,
          role: socket.data.role,
          stakeholderRole: socket.data.stakeholderRole,
          message: String(message).slice(0, 500),
          timestamp: new Date()
        });
      }
    });

    // 7. Disconnect Cleanup
    socket.on('disconnect', () => {
      const code = socket.data?.roomCode;
      if (code && activeRooms.has(code)) {
        const room = activeRooms.get(code);
        room.students.delete(socket.id);
        room.roundActions.delete(socket.id);

        const studentList = Array.from(room.students.values());
        io.to(code).emit('room_roster_update', {
          roomCode: code,
          participantCount: studentList.length,
          students: studentList,
          roundNumber: room.roundNumber,
          paused: room.paused,
          communityWaterTable: room.communityWaterTable,
          communityTds: room.communityTds,
          communitySoe: room.communitySoe,
          currentCrisis: room.currentCrisis
        });
      }
    });
  });
}

module.exports = {
  initializeSocketIO,
  activeRooms
};
