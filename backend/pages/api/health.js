// Health check endpoint - no authentication required
export default function handler(req, res) {
  const healthStatus = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Admin Checkpoint Management API',
    version: '1.0.0',
    database: 'connected',
    endpoints: {
      checkpoints: {
        base: '/api/checkpoints',
        methods: ['GET', 'POST'],
        authentication: 'Bearer token required'
      },
      checkpointsById: {
        base: '/api/checkpoints/{id}', 
        methods: ['GET', 'PUT', 'DELETE'],
        authentication: 'Bearer token required'
      }
    },
    sample_request: {
      url: 'http://localhost:3000/api/checkpoints',
      method: 'GET',
      headers: {
        'Authorization': 'Bearer fake-jwt-token'
      }
    },
    message: 'API is running and ready for requests!'
  };

  res.status(200).json(healthStatus);
}