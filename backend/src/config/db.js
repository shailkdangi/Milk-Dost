const mongoose = require('mongoose');
const { getEnv } = require('./env');

let cached = global._milkDostMongoose;
if (!cached) {
  cached = global._milkDostMongoose = { conn: null, promise: null };
}

function normalizeMongoUri(uri) {
  const match = String(uri).match(/^(mongodb(?:\+srv)?:\/\/)([^:]+):(.+)@([^@/?]+)(.*)$/);
  if (!match) return uri;
  const [, scheme, user, password, host, rest] = match;
  let decodedPassword = password;
  try {
    decodedPassword = decodeURIComponent(password);
  } catch (error) {
    decodedPassword = password;
  }
  return `${scheme}${encodeURIComponent(decodeURIComponent(user))}:${encodeURIComponent(decodedPassword)}@${host}${rest}`;
}

async function connectDB() {
  const { mongodbUri } = getEnv();
  if (!mongodbUri) {
    const error = new Error('MONGODB_URI is not set');
    error.statusCode = 503;
    throw error;
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    mongoose.set('strictQuery', true);
    cached.promise = mongoose
      .connect(normalizeMongoUri(mongodbUri), {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000,
      })
      .then((instance) => instance);
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    cached.conn = null;
    throw error;
  }
}

module.exports = connectDB;
