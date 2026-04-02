import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../models/User';
import { logger } from '../utils/logger';

async function seed() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/escrow_db';
  await mongoose.connect(uri);
  logger.info('Connected to MongoDB for seeding');

  const adminPassword = await bcrypt.hash('Admin@123456', 12);
  const userPassword = await bcrypt.hash('User@123456', 12);

  const users = [
    { email: 'admin@escrow-platform.com', password_hash: adminPassword, first_name: 'System', last_name: 'Admin', role: 'admin', is_verified: true },
    { email: 'arbiter@escrow-platform.com', password_hash: adminPassword, first_name: 'Default', last_name: 'Arbiter', role: 'arbiter', is_verified: true },
    { email: 'buyer@test.com', password_hash: userPassword, first_name: 'Test', last_name: 'Buyer', role: 'buyer', is_verified: true },
    { email: 'seller@test.com', password_hash: userPassword, first_name: 'Test', last_name: 'Seller', role: 'seller', is_verified: true },
  ];

  for (const u of users) {
    await User.updateOne({ email: u.email }, { $setOnInsert: u }, { upsert: true });
    logger.info(`Seeded user: ${u.email}`);
  }

  logger.info('Database seeded successfully');
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  logger.error('Seed failed', { error: err.message });
  process.exit(1);
});
