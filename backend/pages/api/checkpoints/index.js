const Checkpoint = require('../../../src/models/Checkpoint');
const CheckpointService = require('../../../src/services/CheckpointService');
const { verifyAdmin } = require('../../../src/middleware/admin');

export default async function handler(req, res) {
  try {
    // Apply admin authentication middleware
    const authResult = await verifyAdmin(req, res);
    if (!authResult) return; // Response already sent by middleware

    switch (req.method) {
      case 'GET':
        return await handleGet(req, res);
      case 'POST':
        return await handlePost(req, res);
      default:
        return res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' });
    }
  } catch (error) {
    console.error('Checkpoint API Error:', error);
    return res.status(500).json({ 
      error: 'Internal server error', 
      code: 'INTERNAL_ERROR',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}

async function handleGet(req, res) {
  try {
    const checkpoints = await CheckpointService.getAllCheckpoints();
    return res.status(200).json(checkpoints);
  } catch (error) {
    console.error('Get checkpoints error:', error);
    return res.status(500).json({ 
      error: 'Failed to retrieve checkpoints', 
      code: 'DATABASE_ERROR' 
    });
  }
}

async function handlePost(req, res) {
  try {
    const { name, latitude, longitude, active = true } = req.body;

    // Validate required fields
    if (!name || latitude === undefined || longitude === undefined) {
      return res.status(400).json({
        error: 'Missing required fields: name, latitude, longitude',
        code: 'MISSING_FIELDS'
      });
    }

    // Validate data types and ranges
    const validationErrors = Checkpoint.validate({
      name,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      active: Boolean(active)
    });

    if (validationErrors.length > 0) {
      return res.status(400).json({
        error: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: validationErrors
      });
    }

    // Create checkpoint
    const checkpoint = await CheckpointService.createCheckpoint({
      name,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      active: Boolean(active)
    });

    return res.status(201).json(checkpoint);

  } catch (error) {
    console.error('Create checkpoint error:', error);
    
    // Handle duplicate name error
    if (error.code === 'ER_DUP_ENTRY' || error.message?.includes('Duplicate entry')) {
      return res.status(409).json({
        error: 'Checkpoint name already exists',
        code: 'DUPLICATE_NAME'
      });
    }

    return res.status(500).json({ 
      error: 'Failed to create checkpoint', 
      code: 'DATABASE_ERROR' 
    });
  }
}