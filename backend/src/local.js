require('dotenv').config();
const app = require('./app');
const { getEnv } = require('./config/env');

const { port } = getEnv();
app.listen(port, '0.0.0.0', () => {
  console.log(`Milk Dost API listening on http://0.0.0.0:${port}`);
});
