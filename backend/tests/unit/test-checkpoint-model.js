const Checkpoint = require('../../src/models/Checkpoint');

describe('Checkpoint Model', () => {
  describe('validate', () => {
    test('should pass for valid data', () => {
      const data = {
        name: 'Valid Checkpoint',
        latitude: 14.5995,
        longitude: 120.9842,
        active: true
      };
      const errors = Checkpoint.validate(data);
      expect(errors).toHaveLength(0);
    });

    test('should fail for invalid name', () => {
      const data = {
        name: '',
        latitude: 0,
        longitude: 0,
        active: true
      };
      const errors = Checkpoint.validate(data);
      expect(errors).toContain('Invalid name');
    });

    test('should fail for invalid latitude', () => {
      const data = {
        name: 'Test',
        latitude: 100,
        longitude: 0,
        active: true
      };
      const errors = Checkpoint.validate(data);
      expect(errors).toContain('Invalid latitude');
    });

    test('should fail for invalid longitude', () => {
      const data = {
        name: 'Test',
        latitude: 0,
        longitude: 200,
        active: true
      };
      const errors = Checkpoint.validate(data);
      expect(errors).toContain('Invalid longitude');
    });

    test('should fail for invalid active', () => {
      const data = {
        name: 'Test',
        latitude: 0,
        longitude: 0,
        active: 'yes'
      };
      const errors = Checkpoint.validate(data);
      expect(errors).toContain('Invalid active status');
    });
  });
});