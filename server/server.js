const express = require('express');
const cors = require('cors');
const path = require('path');

const bookingsRouter = require('./routes/bookings');
const stylistsRouter = require('./routes/stylists');
const servicesRouter = require('./routes/services');
const formulasRouter = require('./routes/formulas');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS so the React Native front-end can communicate with the server
app.use(cors());

// Middleware for parsing JSON requests
app.use(express.json());

// Mount API Route handlers
app.use('/api/bookings', bookingsRouter);
app.use('/api/stylists', stylistsRouter);
app.use('/api/services', servicesRouter);
app.use('/api/formulas', formulasRouter);

// Base ping endpoint for health checks
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date() });
});

// Serve DB schemas or instructions if hitting home root
app.get('/', (req, res) => {
  res.send('Aura Salon High-Performance pg-pooled PostgreSQL Backend active.');
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`===========================================================`);
  console.log(`✦ AURA SALON API backend server started on port ${PORT}`);
  console.log(`✦ Postgres connection pool maximum: 15 connections`);
  console.log(`✦ Health check endpoint: http://localhost:${PORT}/health`);
  console.log(`===========================================================`);
});
