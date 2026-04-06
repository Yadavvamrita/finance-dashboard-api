const { app, request, registerAndLogin } = require('./helpers');

async function seedRecords(token) {
  const records = [
    { amount: 5000, type: 'income',  category: 'salary',    date: '2024-03-01' },
    { amount: 2000, type: 'income',  category: 'freelance', date: '2024-03-15' },
    { amount: 800,  type: 'expense', category: 'food',      date: '2024-03-05' },
    { amount: 1200, type: 'expense', category: 'housing',   date: '2024-03-10' }
  ];
  for (const r of records) {
    await request(app).post('/api/records').set('Authorization', `Bearer ${token}`).send(r);
  }
}

// ── Dashboard ───────────────

describe('GET /api/dashboard/summary', () => {
  it('returns correct totals', async () => {
    const { token } = await registerAndLogin('admin');
    await seedRecords(token);
    const res = await request(app).get('/api/dashboard/summary').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.total_income).toBe(7000);
    expect(res.body.total_expenses).toBe(2000);
    expect(res.body.net_balance).toBe(5000);
    expect(res.body.total_records).toBe(4);
  });

  it('viewer can access dashboard', async () => {
    const { token } = await registerAndLogin('viewer');
    expect((await request(app).get('/api/dashboard/summary').set('Authorization', `Bearer ${token}`)).status).toBe(200);
  });

  it('returns 401 without token', async () => {
    expect((await request(app).get('/api/dashboard/summary')).status).toBe(401);
  });
});

describe('GET /api/dashboard/categories', () => {
  it('returns category breakdown', async () => {
    const { token } = await registerAndLogin('admin');
    await seedRecords(token);
    const res = await request(app).get('/api/dashboard/categories').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toHaveProperty('category');
    expect(res.body[0]).toHaveProperty('total');
  });

  it('filters by type', async () => {
    const { token } = await registerAndLogin('admin');
    await seedRecords(token);
    const res = await request(app).get('/api/dashboard/categories?type=expense').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.every(c => c.type === 'expense')).toBe(true);
  });
});

describe('GET /api/dashboard/trends/monthly', () => {
  it('returns monthly trends', async () => {
    const { token } = await registerAndLogin('admin');
    await seedRecords(token);
    const res = await request(app).get('/api/dashboard/trends/monthly?year=2024').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toBeInstanceOf(Array);
    if (res.body.length > 0) {
      expect(res.body[0]).toHaveProperty('month');
      expect(res.body[0]).toHaveProperty('income');
      expect(res.body[0]).toHaveProperty('expenses');
    }
  });
});

describe('GET /api/dashboard/recent', () => {
  it('returns recent activity', async () => {
    const { token } = await registerAndLogin('admin');
    await seedRecords(token);
    const res = await request(app).get('/api/dashboard/recent?limit=3').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeLessThanOrEqual(3);
  });
});

// ── Users ────────────

describe('GET /api/users', () => {
  it('admin can list users', async () => {
    const { token } = await registerAndLogin('admin');
    const res = await request(app).get('/api/users').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
  });

  it('viewer CANNOT list users', async () => {
    const { token } = await registerAndLogin('viewer');
    expect((await request(app).get('/api/users').set('Authorization', `Bearer ${token}`)).status).toBe(403);
  });

  it('analyst CANNOT list users', async () => {
    const { token } = await registerAndLogin('analyst');
    expect((await request(app).get('/api/users').set('Authorization', `Bearer ${token}`)).status).toBe(403);
  });
});

describe('POST /api/users', () => {
  it('admin can create a user', async () => {
    const { token } = await registerAndLogin('admin');
    const res = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'New User', email: 'newuser@example.com', password: 'password123', role: 'viewer' });
    expect(res.status).toBe(201);
    expect(res.body.role).toBe('viewer');
    expect(res.body.password).toBeUndefined();
  });
});

describe('PATCH /api/users/:id', () => {
  it('admin can update user role and status', async () => {
    const { token: adminToken } = await registerAndLogin('admin');
    const { user } = await registerAndLogin('viewer');
    const res = await request(app)
      .patch(`/api/users/${user._id || user.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'analyst', status: 'inactive' });
    expect(res.status).toBe(200);
    expect(res.body.role).toBe('analyst');
    expect(res.body.status).toBe('inactive');
  });
});

describe('DELETE /api/users/:id', () => {
  it('admin can delete a user', async () => {
    const { token: adminToken } = await registerAndLogin('admin');
    const { user } = await registerAndLogin('viewer');
    const res = await request(app)
      .delete(`/api/users/${user._id || user.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(204);
  });

  it('admin cannot delete themselves', async () => {
    const { token, user } = await registerAndLogin('admin');
    const res = await request(app)
      .delete(`/api/users/${user._id || user.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });
});
