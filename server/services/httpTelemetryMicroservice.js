// server/services/httpTelemetryMicroservice.js
// Unit II: Standalone Core Node.js `http` Module Microservice (Monolith vs Microservices Demo)
const http = require('http');
const gameEvents = require('./gameEventManager');

function createTelemetryHttpServer() {
  return http.createServer((req, res) => {
    const reqUrl = (req.url || '/').split('?')[0];
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Service-Architecture', 'Node-Core-HTTP-Microservice');
    res.setHeader('Access-Control-Allow-Origin', '*');

    if (req.method === 'GET' && reqUrl === '/health') {
      res.statusCode = 200;
      return res.end(
        JSON.stringify({
          service: 'AquaQuest Telemetry Microservice',
          status: 'UP',
          recentEventCount: gameEvents.getRecentEvents(100).length,
          uptimeSeconds: Number(process.uptime().toFixed(2)),
          timestamp: new Date().toISOString()
        })
      );
    }

    if (req.method === 'GET' && reqUrl === '/events') {
      const recentEvents = gameEvents.getRecentEvents(20);
      res.statusCode = 200;
      return res.end(
        JSON.stringify({
          service: 'AquaQuest Telemetry Microservice',
          count: recentEvents.length,
          events: recentEvents
        })
      );
    }

    res.statusCode = 404;
    return res.end(
      JSON.stringify({
        error: 'Telemetry endpoint not found',
        availableEndpoints: ['/health', '/events']
      })
    );
  });
}

function startTelemetryService(port = process.env.TELEMETRY_PORT || 5050) {
  const telemetryServer = createTelemetryHttpServer();
  telemetryServer.listen(port, () => {
    console.log(`[Telemetry Microservice] Core HTTP server listening on port ${port}`);
  });
  return telemetryServer;
}

if (require.main === module) {
  startTelemetryService();
}

module.exports = {
  createTelemetryHttpServer,
  startTelemetryService
};
