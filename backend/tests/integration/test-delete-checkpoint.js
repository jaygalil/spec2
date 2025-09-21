// Using built-in fetch in Node 18+

describe('Delete Checkpoint Integration', () => {
  it('should delete a checkpoint and verify removal', async () => {
    const deleteResponse = await fetch('http://localhost:3000/api/checkpoints/1', {
      method: 'DELETE',
      headers: {
        'Authorization': 'Bearer fake-jwt-token'
      }
    });

    expect(deleteResponse.status).toBe(204);

    const listResponse = await fetch('http://localhost:3000/api/checkpoints', {
      headers: {
        'Authorization': 'Bearer fake-jwt-token'
      }
    });

    expect(listResponse.status).toBe(200);
    const list = await listResponse.json();
    expect(list.some(c => c.id === 1)).toBe(false);
  });
});