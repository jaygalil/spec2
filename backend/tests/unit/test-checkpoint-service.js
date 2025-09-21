const CheckpointService = require('../../src/services/CheckpointService');

describe('CheckpointService', () => {
  describe('createCheckpoint', () => {
    test('should throw error for invalid data', async () => {
      const invalidData = {
        name: '',
        latitude: 0,
        longitude: 0,
        active: true
      };
      await expect(CheckpointService.createCheckpoint(invalidData)).rejects.toThrow('Validation failed');
    });
  });

  describe('updateCheckpoint', () => {
    test('should throw error for invalid data', async () => {
      const invalidData = {
        name: 'a'.repeat(256), // too long
        latitude: 0,
        longitude: 0,
        active: true
      };
      await expect(CheckpointService.updateCheckpoint(1, invalidData)).rejects.toThrow('Validation failed');
    });
  });
});