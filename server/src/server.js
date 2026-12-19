const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = require('./app');
const connectDB = require('./config/db');

const startServer = async () => {
  try {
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
