// Using built-in fetch in Node 18+

describe('Update Checkpoint Integration', () => {
  it('should update a checkpoint and verify', async () => {
    const updateResponse = await fetch('http://localhost:3000/api/checkpoints/1', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer fake-jwt-token'
      },
      body: JSON.stringify({
        name: 'Updated Integration Test'
      })
    });

    expect(updateResponse.status).toBe(200);
    const updated = await updateResponse.json();
    expect(updated.name).toBe('Updated Integration Test');
  });
});