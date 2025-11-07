import { rest } from 'msw';

export const handlers = [
  // Auth endpoints
  rest.post('/api/auth/login', (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        user: {
          id: '123',
          email: 'test@example.com',
        },
        token: 'mock-jwt-token',
      })
    );
  }),

  // Analysis endpoints
  rest.get('/api/analysis/:id', (req, res, ctx) => {
    const { id } = req.params;
    return res(
      ctx.status(200),
      ctx.json({
        id,
        status: 'completed',
        results: {
          prices: {
            average: 100,
            median: 95,
            outliers: [],
          },
          quantities: {
            total: 1000,
            trend: 'increasing',
          },
        },
        createdAt: new Date().toISOString(),
      })
    );
  }),

  rest.post('/api/analysis', async (req, res, ctx) => {
    const body = await req.json();
    return res(
      ctx.status(201),
      ctx.json({
        id: 'new-analysis-123',
        status: 'pending',
        params: body,
        createdAt: new Date().toISOString(),
      })
    );
  }),

  // Metrics endpoint
  rest.post('/api/metrics', async (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({ message: 'Metrics recorded' })
    );
  }),

  // UN COMTRADE endpoints
  rest.get('/api/comtrade/data', (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        data: [
          {
            year: 2024,
            period: 1,
            value: 1000000,
            quantity: 5000,
          },
        ],
      })
    );
  }),
];