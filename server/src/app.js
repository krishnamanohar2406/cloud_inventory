const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const ApiError = require('./utils/ApiError');
const healthRoutes = require('./routes/health.routes');
const resourceRoutes = require('./routes/resource.routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const allowedOrigins = (
  process.env.CORS_ORIGINS
  || 'http://localhost:5173,http://127.0.0.1:5173'
).split(',').map((origin) => origin.trim()).filter(Boolean);

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(ApiError.forbidden('Origin is not allowed'));
  },
}));
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/health', healthRoutes);
app.use('/api/resources', resourceRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
