const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = require('./app');
const connectDB = require('./config/db');

const startServer = async () => {
  try {
    if (!process.env.API_BEARER_TOKEN || process.env.API_BEARER_TOKEN.length < 32) {
      throw new Error('API_BEARER_TOKEN must be configured with at least 32 characters');
    }

    await connectDB();
    const port = Number(process.env.PORT) || 5000;

    app.listen(port, () => {
      console.log(`CloudInventory API listening on port ${port}`);
    });
  } catch (error) {
    console.error('Unable to start CloudInventory API:', error);
    process.exitCode = 1;
  }
};

startServer();
