import dotenv from 'dotenv/config';
import app from './app.js';
import connectDB from './dev-data/db.js';

const PORT = process.env.PORT || 3004;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Review Service running on port ${PORT}`);
  });
};

startServer();
