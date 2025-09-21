// Using built-in fetch in Node 18+

describe('GET /api/checkpoints', () => {
  it('should return list of checkpoints', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints', {
      headers: {
        'Authorization': 'Bearer fake-jwt-token'
      }
    });

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(Array.isArray(data)).toBe(true);
    if (data.length > 0) {
      expect(data[0]).toHaveProperty('id');
      expect(data[0]).toHaveProperty('name');
      expect(data[0]).toHaveProperty('latitude');
      expect(data[0]).toHaveProperty('longitude');
      expect(data[0]).toHaveProperty('active');
      expect(data[0]).toHaveProperty('created_at');
      expect(data[0]).toHaveProperty('updated_at');
    }
  });

  it('should return 401 for unauthorized', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints');
    expect(response.status).toBe(401);
  });
});