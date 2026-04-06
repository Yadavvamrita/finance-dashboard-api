const { app, request, registerAndLogin } = require('./helpers');

const VALID_RECORD = {
  amount: 1500, type: 'income', category: 'salary',
  date: '2024-03-01', notes: 'March salary'
};

async function createRecord(token, payload = VALID_RECORD) {
  return request(app).post('/api/records').set('Authorization', `Bearer ${token}`).send(payload);
}

describe('GET /api/records', () => {
  it('viewer can list records', async () => {
    const { token } = await registerAndLogin('viewer');
    const res = await request(app).get('/api/records').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
    expect(res.body.meta).toBeDefined();
  });

  it('returns 401 without token', async () => {
    expect((await request(app).get('/api/records')).status).toBe(401);
  });

  it('filters by type', async () => {
    const { token } = await registerAndLogin('analyst');
    await createRecord(token, { ...VALID_RECORD, type: 'income' });
    await createRecord(token, { ...VALID_RECORD, type: 'expense', category: 'food', amount: 50 });
    const res = await request(app).get('/api/records?type=income').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.every(r => r.type === 'income')).toBe(true);
  });

  it('filters by date range', async () => {
    const { token } = await registerAndLogin('analyst');
    await createRecord(token, { ...VALID_RECORD, date: '2024-01-15' });
    await createRecord(token, { ...VALID_RECORD, date: '2024-06-20' });
    const res = await request(app)
      .get('/api/records?dateFrom=2024-01-01&dateTo=2024-03-31')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    res.body.data.forEach(r => {
      expect(new Date(r.date) <= new Date('2024-03-31T23:59:59Z')).toBe(true);
    });
  });

  it('paginates results', async () => {
    const { token } = await registerAndLogin('analyst');
    for (let i = 0; i < 5; i++) await createRecord(token, { ...VALID_RECORD, amount: 100 + i });
    const res = await request(app).get('/api/records?page=1&limit=3').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.meta.total).toBe(5);
    expect(res.body.meta.pages).toBe(2);
  });
});

describe('POST /api/records', () => {
  it('analyst can create a record', async () => {
    const { token } = await registerAndLogin('analyst');
    const res = await createRecord(token);
    expect(res.status).toBe(201);
    expect(res.body.amount).toBe(1500);
    expect(res.body.type).toBe('income');
    expect(res.body.createdBy).toBeDefined();
  });

  it('admin can create a record', async () => {
    const { token } = await registerAndLogin('admin');
    expect((await createRecord(token)).status).toBe(201);
  });

  it('viewer CANNOT create a record', async () => {
    const { token } = await registerAndLogin('viewer');
    expect((await createRecord(token)).status).toBe(403);
  });

  it('rejects invalid amount', async () => {
    const { token } = await registerAndLogin('analyst');
    expect((await createRecord(token, { ...VALID_RECORD, amount: -100 })).status).toBe(422);
  });

  it('rejects invalid type', async () => {
    const { token } = await registerAndLogin('analyst');
    expect((await createRecord(token, { ...VALID_RECORD, type: 'invalid' })).status).toBe(422);
  });

  it('rejects invalid date format', async () => {
    const { token } = await registerAndLogin('analyst');
    expect((await createRecord(token, { ...VALID_RECORD, date: 'not-a-date' })).status).toBe(422);
  });

  it('rejects missing required fields', async () => {
    const { token } = await registerAndLogin('analyst');
    expect((await createRecord(token, { amount: 100 })).status).toBe(422);
  });
});

describe('PATCH /api/records/:id', () => {
  it('analyst can update a record', async () => {
    const { token } = await registerAndLogin('analyst');
    const created = await createRecord(token);
    const res = await request(app)
      .patch(`/api/records/${created.body._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 2000, notes: 'Updated' });
    expect(res.status).toBe(200);
    expect(res.body.amount).toBe(2000);
    expect(res.body.notes).toBe('Updated');
  });

  it('viewer CANNOT update a record', async () => {
    const { token: aToken } = await registerAndLogin('analyst');
    const { token: vToken } = await registerAndLogin('viewer');
    const created = await createRecord(aToken);
    const res = await request(app)
      .patch(`/api/records/${created.body._id}`)
      .set('Authorization', `Bearer ${vToken}`)
      .send({ amount: 999 });
    expect(res.status).toBe(403);
  });

  it('returns 404 for non-existent record', async () => {
    const { token } = await registerAndLogin('analyst');
    const res = await request(app)
      .patch('/api/records/000000000000000000000001')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 500 });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/records/:id', () => {
  it('admin can soft-delete a record', async () => {
    const { token } = await registerAndLogin('admin');
    const created = await createRecord(token);
    const del = await request(app)
      .delete(`/api/records/${created.body._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(204);
    const get = await request(app)
      .get(`/api/records/${created.body._id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(get.status).toBe(404);
  });

  it('analyst CANNOT delete a record', async () => {
    const { token } = await registerAndLogin('analyst');
    const created = await createRecord(token);
    expect((await request(app).delete(`/api/records/${created.body._id}`).set('Authorization', `Bearer ${token}`)).status).toBe(403);
  });

  it('viewer CANNOT delete a record', async () => {
    const { token: aToken } = await registerAndLogin('analyst');
    const { token: vToken } = await registerAndLogin('viewer');
    const created = await createRecord(aToken);
    expect((await request(app).delete(`/api/records/${created.body._id}`).set('Authorization', `Bearer ${vToken}`)).status).toBe(403);
  });
});
