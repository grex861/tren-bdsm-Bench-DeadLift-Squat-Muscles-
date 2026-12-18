const express = require('express');
const helmet = require('helmet');
const path = require('node:path');
const { loadConfig } = require('./config');
const { openDatabase } = require('./database');
const { authenticate } = require('./middleware/auth');
const { errorHandler, asyncRoute } = require('./errors');
const { authRoutes } = require('./routes/auth');
const { profileRoutes } = require('./routes/profile');
const { nutritionRoutes } = require('./routes/nutrition');
const { chatRoutes } = require('./routes/chat');
const { recommendationsRoutes } = require('./routes/recommendations');
const { createChatService } = require('./services/chat');
const { seedDemo } = require('./demo');

async function createApp(options = {}) {
  const config = options.config || loadConfig();
  const db = options.database || await openDatabase(config.databasePath);
  try {
    if (config.demo) await seedDemo(db);
    const app = express();
    const auth = authenticate(db, config.secret);
    const chat = createChatService(db, config, options.llmClient);
    const chatRouter = chatRoutes(auth, chat, config);
    app.disable('x-powered-by');
    app.set('trust proxy', config.trustProxy);
    app.use(helmet({ contentSecurityPolicy: { directives: { scriptSrc: ["'self'"], styleSrc: ["'self'"], styleSrcAttr: ["'unsafe-inline'"], fontSrc: ["'self'"], imgSrc: ["'self'", 'data:'], connectSrc: ["'self'"], upgradeInsecureRequests: null } } }));
    app.use(express.json({ limit: '16kb' }));
    app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
    app.get('/api/health', asyncRoute(async (_req, res) => {
      await db.get('SELECT 1');
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    }));
    app.get('/api/config', (_req, res) => res.json({ demo: config.demo, assistant_mode: chat.mode }));
    app.use('/api/auth', authRoutes(db, config));
    app.use('/api/profile', profileRoutes(db, auth));
    app.use('/api/nutrition', nutritionRoutes(auth));
    app.use('/api/chat', chatRouter);
    app.use('/api/recommendations', recommendationsRoutes(auth, chatRouter));
    app.use('/api', (_req, res) => res.status(404).json({ error: 'Маршрут API не найден.', code: 'NOT_FOUND' }));
    app.get('/vendor/chart.umd.js', (_req, res) => res.sendFile(path.join(__dirname, '..', 'node_modules', 'chart.js', 'dist', 'chart.umd.js')));
    const frontend = path.join(__dirname, '..', '..', 'frontend', 'static');
    app.use(express.static(frontend, { maxAge: 0 }));
    app.get('*', (_req, res) => res.sendFile(path.join(frontend, 'index.html')));
    app.use(errorHandler);
    app.locals.db = db;
    app.locals.config = config;
    app.locals.close = () => db.close();
    return app;
  } catch (error) {
    await db.close();
    throw error;
  }
}

module.exports = { createApp };
