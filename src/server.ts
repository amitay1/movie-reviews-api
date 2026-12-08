import mongoose from 'mongoose';
import { createApp } from './app';
import { config } from './config';
import { createMongoRepositories } from './repositories/mongo';

const start = async () => {
  await mongoose.connect(config.mongoUri);
  console.log(`Connected to MongoDB at ${config.mongoUri}`);
  const app = createApp(createMongoRepositories(), {
    jwtSecret: config.jwtSecret,
    jwtExpiresIn: config.jwtExpiresIn,
  });
  app.listen(config.port, () => {
    console.log(`Movie Reviews API listening on http://localhost:${config.port}`);
    console.log(`Swagger docs: http://localhost:${config.port}/api-docs`);
  });
};

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
