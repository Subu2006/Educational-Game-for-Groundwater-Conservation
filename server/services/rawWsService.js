// server/services/rawWsService.js
// Unit III: Native WebSocket Server (ws) mounted on /ws/telemetry alongside Socket.IO
const { WebSocketServer } = require('ws');
const { activeRooms } = require('./socketService');

function attachRawWebSocketServer(httpServer) {
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    const pathname = (request.url || '').split('?')[0];
    if (pathname === '/ws/telemetry') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
    // Leave /socket.io/* untouched for Socket.IO's own upgrade handler
  });

  wss.on('connection', (ws) => {
    ws.send(
      JSON.stringify({
        type: 'WS_TELEMETRY_CONNECTED',
        activeSocketRooms: activeRooms.size,
        timestamp: new Date().toISOString()
      })
    );

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        ws.send(
          JSON.stringify({
            type: 'WS_TELEMETRY_ACK',
            echo: msg,
            activeSocketRooms: activeRooms.size,
            uptimeSec: Math.round(process.uptime()),
            timestamp: new Date().toISOString()
          })
        );
      } catch (e) {
        ws.send(JSON.stringify({ type: 'WS_ERROR', error: 'Invalid JSON message' }));
      }
    });
  });

  return wss;
}

module.exports = { attachRawWebSocketServer };
