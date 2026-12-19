// Express app configuration (kept separate from server.js so tests can import it).
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const config = require('./config/env');
const sanitize = require('./middleware/sanitize');
const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const incidentRoutes = require('./routes/incidentRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const alertRoutes = require('./routes/alertRoutes');
const statusRoutes = require('./routes/statusRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.set('trust proxy', config.trustProxyHops); // needed behind Render's proxy for secure cookies / rate limits
app.use(helmet());
app.use(
  cors({
    origin: config.clientUrls,
    credentials: true, // allow the auth cookie to be sent
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(sanitize);
if (config.nodeEnv !== 'test') app.use(morgan('dev'));

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/status', statusRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
