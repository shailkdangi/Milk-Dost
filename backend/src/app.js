require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { getEnv } = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.get('/admin', (req, res) => res.sendFile(require('path').join(__dirname, '../public/admin.html')));

const { corsOrigin } = getEnv();
app.use(
  cors({
    origin: corsOrigin === '*' ? '*' : corsOrigin.split(',').map((item) => item.trim()),
  })
);
app.use(express.json({ limit: '1mb' }));

let deliveryIndexMigration;
async function migrateDeliveryIndexes() {
  if (!deliveryIndexMigration) {
    deliveryIndexMigration = (async () => {
      const Delivery = require('./models/Delivery');
      const collection = Delivery.collection;
      const indexes = await collection.indexes();
      const legacyUnique = indexes.find((index) => index.unique && index.key?.subscriptionId === 1);
      if (legacyUnique) await collection.dropIndex(legacyUnique.name);
      await collection.createIndex({ vendorId: 1, subscriptionId: 1, date: 1, shift: 1 });
    })().catch((error) => {
      deliveryIndexMigration = null;
      throw error;
    });
  }
  return deliveryIndexMigration;
}

app.use(async (req, res, next) => {
  if (req.path === '/api/health' || req.path === '/health') return next();
  try {
    await connectDB();
    await migrateDeliveryIndexes();
    next();
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    const wrapped = new Error('Database connection failed');
    wrapped.statusCode = 503;
    next(wrapped);
  }
});

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
