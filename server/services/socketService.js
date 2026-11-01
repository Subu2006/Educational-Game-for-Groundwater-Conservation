// server/services/socketService.js
// Unit III: Real-Time Communication via Socket.IO for Live Classroom Challenges & Leaderboards

const activeRooms = new Map(); // roomCode -> { teacherId, students: Map(socketId -> { username, score, waterTable }), crisis: null }

function initializeSocketIO(io) {
  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    // 1. Join Classroom Room
    socket.on('join_room', ({ roomCode, username, role, userId }) => {
      const code = (roomCode || '').toUpperCase().trim();
      socket.join(code);
      socket.data = { roomCode: code, username, role, userId };

      if (!activeRooms.has(code)) {
        activeRooms.set(code, {
          roomCode: code,
          teacherSocketId: role === 'TEACHER' ? socket.id : null,
          students: new Map(),
          communityWaterTable: 22.0,
          currentCrisis: null
        });
      }

      const room = activeRooms.get(code);
      if (role === 'STUDENT') {
        room.students.set(socket.id, {
          userId,
          username,
          sustainabilityScore: 70,
          waterTable: 22.0,
          stageOfExtraction: 85.0
        });
      } else if (role === 'TEACHER') {
        room.teacherSocketId = socket.id;
      }

      // Broadcast updated roster to the room
      const studentList = Array.from(room.students.values());
      io.to(code).emit('room_roster_update', {
        roomCode: code,
        participantCount: studentList.length,
        students: studentList,
        communityWaterTable: room.communityWaterTable,
        currentCrisis: room.currentCrisis
      });

      console.log(`[Socket.IO] ${username} (${role}) joined classroom room ${code}`);
    });

    // 2. Student Submits Turn Decision in Live Challenge
    socket.on('submit_live_turn', ({ roomCode, sustainabilityScore, waterTable, stageOfExtraction }) => {
      const code = (roomCode || socket.data?.roomCode || '').toUpperCase();
      const room = activeRooms.get(code);

      if (room && room.students.has(socket.id)) {
        const student = room.students.get(socket.id);
        student.sustainabilityScore = sustainabilityScore;
        student.waterTable = waterTable;
        student.stageOfExtraction = stageOfExtraction;

        // Recalculate average community water table
        const allStudents = Array.from(room.students.values());
        const avgWaterTable = Number(
          (allStudents.reduce((acc, s) => acc + s.waterTable, 0) / allStudents.length).toFixed(1)
        );
        room.communityWaterTable = avgWaterTable;

        // Sort for live leaderboard
        const rankedLeaderboard = [...allStudents].sort(
          (a, b) => b.sustainabilityScore - a.sustainabilityScore
        );

        io.to(code).emit('live_leaderboard_update', {
          roomCode: code,
          leaderboard: rankedLeaderboard,
          communityWaterTable: avgWaterTable
        });
      }
    });

    // 3. Teacher Triggers Classroom Crisis Event
    socket.on('trigger_crisis_event', ({ roomCode, crisisType, description, timeLimitSeconds }) => {
      const code = (roomCode || socket.data?.roomCode || '').toUpperCase();
      const room = activeRooms.get(code);

      if (room && socket.data?.role === 'TEACHER') {
        room.currentCrisis = {
          crisisType,
          description,
          timeLimitSeconds: timeLimitSeconds || 45,
          timestamp: new Date()
        };

        io.to(code).emit('crisis_event_broadcast', {
          roomCode: code,
          crisis: room.currentCrisis
        });

        console.log(`[Socket.IO] Teacher triggered crisis '${crisisType}' in room ${code}`);
      }
    });

    // 4. Live Classroom Chat / Teacher Encouragement
    socket.on('send_classroom_message', ({ roomCode, message }) => {
      const code = (roomCode || socket.data?.roomCode || '').toUpperCase();
      if (code && socket.data?.username) {
        io.to(code).emit('classroom_message_broadcast', {
          sender: socket.data.username,
          role: socket.data.role,
          message,
          timestamp: new Date()
        });
      }
    });

    // 5. Disconnect Cleanup
    socket.on('disconnect', () => {
      const code = socket.data?.roomCode;
      if (code && activeRooms.has(code)) {
        const room = activeRooms.get(code);
        room.students.delete(socket.id);

        const studentList = Array.from(room.students.values());
        io.to(code).emit('room_roster_update', {
          roomCode: code,
          participantCount: studentList.length,
          students: studentList,
          communityWaterTable: room.communityWaterTable,
          currentCrisis: room.currentCrisis
        });
      }
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });
}

module.exports = {
  initializeSocketIO,
  activeRooms
};
