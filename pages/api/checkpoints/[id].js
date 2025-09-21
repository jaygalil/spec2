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

  const { id } = req.query;

  try {
    if (req.method === 'GET') {
      const checkpoint = await CheckpointService.getCheckpointById(parseInt(id));
      res.status(200).json(checkpoint);
    } else if (req.method === 'PUT') {
      const { name, latitude, longitude, active } = req.body;

      const updateData = {};
      if (name !== undefined) updateData.name = name;
      if (latitude !== undefined) updateData.latitude = parseFloat(latitude);
      if (longitude !== undefined) updateData.longitude = parseFloat(longitude);
      if (active !== undefined) updateData.active = Boolean(active);

      const checkpoint = await CheckpointService.updateCheckpoint(parseInt(id), updateData);
      res.status(200).json(checkpoint);
    } else if (req.method === 'DELETE') {
      await CheckpointService.deleteCheckpoint(parseInt(id));
      res.status(204).end();
    } else {
      res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('API Error:', error);
    if (error.message.includes('not found')) {
      res.status(404).json({ error: 'Checkpoint not found' });
    } else if (error.message.includes('Validation failed')) {
      res.status(400).json({ error: error.message });
    } else {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}