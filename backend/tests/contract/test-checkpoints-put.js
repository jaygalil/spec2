// Using built-in fetch in Node 18+

describe('PUT /api/checkpoints/{id}', () => {
  it('should update a checkpoint', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints/1', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer fake-jwt-token'
      },
      body: JSON.stringify({
        name: 'Updated Checkpoint'
      })
    });

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data).toHaveProperty('id');
    expect(data.name).toBe('Updated Checkpoint');
    expect(data).toHaveProperty('updated_at');
  });

  it('should return 404 for not found', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints/999', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer fake-jwt-token'
      },
      body: JSON.stringify({
        name: 'Test'
      })
    });

    expect(response.status).toBe(404);
  });

  it('should return 401 for unauthorized', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints/1', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: 'Test'
      })
    });

    expect(response.status).toBe(401);
  });
});