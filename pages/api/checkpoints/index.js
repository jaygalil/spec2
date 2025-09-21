const jwt = require('jsonwebtoken');
const CheckpointService = require('../../backend/src/services/CheckpointService');

export default async function handler(req, res) {
  // Authentication and authorization
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret');
    if (decoded.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    req.user = decoded;
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  // Logging
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url} - User: ${req.user.id}`);

  try {
    if (req.method === 'POST') {
      const { name, latitude, longitude, active = true } = req.body;

      if (!name || latitude === undefined || longitude === undefined) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const checkpoint = await CheckpointService.createCheckpoint({
        name,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        active: Boolean(active)
      });

      res.status(201).json(checkpoint);
    } else if (req.method === 'GET') {
      const checkpoints = await CheckpointService.getAllCheckpoints();
      res.status(200).json(checkpoints);
    } else {
      res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('API Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}