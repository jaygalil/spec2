// Using built-in fetch in Node 18+

describe('GET /api/checkpoints/{id}', () => {
  it('should return a checkpoint', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints/1', {
      headers: {
        'Authorization': 'Bearer fake-jwt-token'
      }
    });

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toHaveProperty('id');
    expect(data).toHaveProperty('name');
    expect(data).toHaveProperty('latitude');
    expect(data).toHaveProperty('longitude');
    expect(data).toHaveProperty('active');
    expect(data).toHaveProperty('created_at');
    expect(data).toHaveProperty('updated_at');
  });

  it('should return 404 for not found', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints/999', {
      headers: {
        'Authorization': 'Bearer fake-jwt-token'
      }
    });

    expect(response.status).toBe(404);
  });

  it('should return 401 for unauthorized', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints/1');
    expect(response.status).toBe(401);
  });
});