const Checkpoint = require('../../../src/models/Checkpoint');
const CheckpointService = require('../../../src/services/CheckpointService');
const { verifyAdmin } = require('../../../src/middleware/admin');

export default async function handler(req, res) {
  try {
    // Apply admin authentication middleware
    const authResult = await verifyAdmin(req, res);
    if (!authResult) return; // Response already sent by middleware

    const { id } = req.query;

    // Validate ID parameter
    const checkpointId = parseInt(id, 10);
    if (isNaN(checkpointId) || checkpointId <= 0) {
      return res.status(400).json({
        error: 'Invalid checkpoint ID',
        code: 'INVALID_ID'
      });
    }

    switch (req.method) {
      case 'GET':
        return await handleGet(req, res, checkpointId);
      case 'PUT':
        return await handlePut(req, res, checkpointId);
      case 'DELETE':
        return await handleDelete(req, res, checkpointId);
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

async function handleGet(req, res, id) {
  try {
    const checkpoint = await CheckpointService.getCheckpointById(id);
    
    if (!checkpoint) {
      return res.status(404).json({
        error: 'Checkpoint not found',
        code: 'NOT_FOUND'
      });
    }

    return res.status(200).json(checkpoint);
  } catch (error) {
    console.error('Get checkpoint error:', error);
    
    // Check if error is about checkpoint not found
    if (error.message.includes('Checkpoint not found')) {
      return res.status(404).json({
        error: 'Checkpoint not found',
        code: 'NOT_FOUND'
      });
    }
    
    return res.status(500).json({ 
      error: 'Failed to retrieve checkpoint', 
      code: 'DATABASE_ERROR' 
    });
  }
}

async function handlePut(req, res, id) {
  try {
    // Check if checkpoint exists first
    const existingCheckpoint = await CheckpointService.getCheckpointById(id);
    if (!existingCheckpoint) {
      return res.status(404).json({
        error: 'Checkpoint not found',
        code: 'NOT_FOUND'
      });
    }

    const { name, latitude, longitude, active } = req.body;
    const updateData = {};

    // Only include fields that are provided
    if (name !== undefined) updateData.name = name;
    if (latitude !== undefined) updateData.latitude = parseFloat(latitude);
    if (longitude !== undefined) updateData.longitude = parseFloat(longitude);
    if (active !== undefined) updateData.active = Boolean(active);

    // If no fields to update, return current checkpoint
    if (Object.keys(updateData).length === 0) {
      return res.status(200).json(existingCheckpoint);
    }

    // Validate only the fields being updated
    const validationErrors = Checkpoint.validatePartial(updateData);

    if (validationErrors.length > 0) {
      return res.status(400).json({
        error: 'Validation failed',
        code: 'VALIDATION_ERROR',
        details: validationErrors
      });
    }

    // Update checkpoint
    const updatedCheckpoint = await CheckpointService.updateCheckpoint(id, updateData);
    return res.status(200).json(updatedCheckpoint);

  } catch (error) {
    console.error('Update checkpoint error:', error);
    
    // Handle duplicate name error
    if (error.code === 'ER_DUP_ENTRY' || error.message?.includes('Duplicate entry')) {
      return res.status(409).json({
        error: 'Checkpoint name already exists',
        code: 'DUPLICATE_NAME'
      });
    }

    return res.status(500).json({ 
      error: 'Failed to update checkpoint', 
      code: 'DATABASE_ERROR' 
    });
  }
}

async function handleDelete(req, res, id) {
  try {
    // Check if checkpoint exists first
    const existingCheckpoint = await CheckpointService.getCheckpointById(id);
    if (!existingCheckpoint) {
      return res.status(404).json({
        error: 'Checkpoint not found',
        code: 'NOT_FOUND'
      });
    }

    // Delete checkpoint
    await CheckpointService.deleteCheckpoint(id);
    
    return res.status(204).end(); // No content response for successful delete

  } catch (error) {
    console.error('Delete checkpoint error:', error);
    return res.status(500).json({ 
      error: 'Failed to delete checkpoint', 
      code: 'DATABASE_ERROR' 
    });
  }
}