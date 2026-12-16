require('dotenv').config();

// Opening hours are in shop time, but hosted servers usually run on UTC.
process.env.TZ = process.env.TZ || 'Africa/Addis_Ababa';

const express = require('express');
const cors = require('cors');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();
// Behind one hosting proxy, so the visitor's own address is used for the attempt limits.
app.set('trust proxy', 1);
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5177' }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (request, response) => response.json({ status: 'ok' }));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/platform', require('./routes/platformRoutes'));
app.use('/api', require('./routes/publicRoutes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
