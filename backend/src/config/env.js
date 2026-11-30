function getEnv() {
  return {
    mongodbUri: process.env.MONGODB_URI || '',
    jwtAccessSecret: process.env.JWT_ACCESS_SECRET || '',
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || '',
    nodeEnv: process.env.NODE_ENV || 'development',
    corsOrigin: process.env.CORS_ORIGIN || '*',
    port: Number(process.env.PORT) || 5000,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    adminToken: process.env.ADMIN_TOKEN || '',
  };
}

module.exports = { getEnv };
