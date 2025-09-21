// Using built-in fetch in Node 18+

describe('Create Checkpoint Integration', () => {
  it('should create a checkpoint and verify in list', async () => {
    const createResponse = await fetch('http://localhost:3000/api/checkpoints', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer fake-jwt-token'
      },
      body: JSON.stringify({
        name: 'Integration Test Checkpoint',
        latitude: 10.0,
        longitude: 20.0,
        active: true
      })
    });

    expect(createResponse.status).toBe(201);
    const created = await createResponse.json();
    expect(created).toHaveProperty('id');

    const listResponse = await fetch('http://localhost:3000/api/checkpoints', {
      headers: {
        'Authorization': 'Bearer fake-jwt-token'
      }
    });

    expect(listResponse.status).toBe(200);
    const list = await listResponse.json();
    expect(list.some(c => c.id === created.id && c.name === 'Integration Test Checkpoint')).toBe(true);
  });
});