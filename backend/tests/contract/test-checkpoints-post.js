// Using built-in fetch in Node 18+

describe('POST /api/checkpoints', () => {
  it('should create a new checkpoint', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer fake-jwt-token'
      },
      body: JSON.stringify({
        name: 'Test Checkpoint',
        latitude: 14.5995,
        longitude: 120.9842,
        active: true
      })
    });

    expect(response.status).toBe(201);
    const data = await response.json();
    expect(data).toHaveProperty('id');
    expect(data.name).toBe('Test Checkpoint');
    expect(data.latitude).toBe(14.5995);
    expect(data.longitude).toBe(120.9842);
    expect(data.active).toBe(true);
    expect(data).toHaveProperty('created_at');
    expect(data).toHaveProperty('updated_at');
  });

  it('should return 400 for invalid data', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer fake-jwt-token'
      },
      body: JSON.stringify({
        name: '',
        latitude: 100,
        longitude: 0
      })
    });

    expect(response.status).toBe(400);
  });

  it('should return 401 for unauthorized', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: 'Test',
        latitude: 0,
        longitude: 0
      })
    });

    expect(response.status).toBe(401);
  });
});