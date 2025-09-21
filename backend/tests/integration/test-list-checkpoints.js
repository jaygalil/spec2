// Using built-in fetch in Node 18+

describe('List Checkpoints Integration', () => {
  it('should list all checkpoints', async () => {
    const response = await fetch('http://localhost:3000/api/checkpoints', {
      headers: {
        'Authorization': 'Bearer fake-jwt-token'
      }
    });

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(Array.isArray(data)).toBe(true);
  });
});