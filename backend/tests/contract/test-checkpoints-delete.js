// Using built-in fetch in Node 18+

describe('DELETE /api/checkpoints/{id}', () => {
  it('should delete a checkpoint', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints/1', {
      method: 'DELETE',
      headers: {
        'Authorization': 'Bearer fake-jwt-token'
      }
    });

    expect(response.status).toBe(204);
  });

  it('should return 404 for not found', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints/999', {
      method: 'DELETE',
      headers: {
        'Authorization': 'Bearer fake-jwt-token'
      }
    });

    expect(response.status).toBe(404);
  });

  it('should return 401 for unauthorized', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints/1', {
      method: 'DELETE'
    });

    expect(response.status).toBe(401);
  });
});