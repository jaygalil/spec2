const Checkpoint = require('../models/Checkpoint');

class CheckpointService {
  static async getAllCheckpoints() {
    try {
      return await Checkpoint.findAll();
    } catch (error) {
      throw new Error('Failed to retrieve checkpoints: ' + error.message);
    }
  }

  static async getCheckpointById(id) {
    try {
      const checkpoint = await Checkpoint.findById(id);
      if (!checkpoint) {
        throw new Error('Checkpoint not found');
      }
      return checkpoint;
    } catch (error) {
      throw new Error('Failed to retrieve checkpoint: ' + error.message);
    }
  }

  static async createCheckpoint(data) {
    try {
      const errors = Checkpoint.validate(data);
      if (errors.length > 0) {
        throw new Error('Validation failed: ' + errors.join(', '));
      }
      return await Checkpoint.create(data);
    } catch (error) {
      throw new Error('Failed to create checkpoint: ' + error.message);
    }
  }

  static async updateCheckpoint(id, data) {
    try {
      const errors = Checkpoint.validatePartial(data);
      if (errors.length > 0) {
        throw new Error('Validation failed: ' + errors.join(', '));
      }
      return await Checkpoint.update(id, data);
    } catch (error) {
      throw new Error('Failed to update checkpoint: ' + error.message);
    }
  }

  static async deleteCheckpoint(id) {
    try {
      return await Checkpoint.delete(id);
    } catch (error) {
      throw new Error('Failed to delete checkpoint: ' + error.message);
    }
  }
}

module.exports = CheckpointService;