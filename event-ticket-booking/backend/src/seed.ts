/** Creates a demo admin, a demo user and sample events. Safe to run more than once. */
import fs from 'fs';
import path from 'path';
import { config } from './config';
import { openDatabase } from './db';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';
import { AuthService } from './services/authService';

async function main() {
  fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
  const db = openDatabase(config.dbFile);
  const users = new UserRepository(db);
  const events = new EventRepository(db);
  const auth = new AuthService(users, config.jwtSecret);

  if (!users.findByEmail('admin@example.com')) {
    await auth.createUserWithRole({ name: 'Admin', email: 'admin@example.com', password: 'Admin@1234', role: 'admin' });
  }
  if (!users.findByEmail('user@example.com')) {
    await auth.createUserWithRole({ name: 'Demo User', email: 'user@example.com', password: 'User@1234', role: 'user' });
  }

  const inDays = (days: number, hour: number) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + days);
    d.setUTCHours(hour, 30, 0, 0);
    return d.toISOString();
  };

  const samples = [
    { code: 'MUS-001', name: 'Midnight Raga Fusion', venue: 'Phoenix Arena, Chennai', category: 'concert', dateTime: inDays(6, 13), price: 1499, seatsAvailable: 120 },
    { code: 'CNF-002', name: 'DevSummit South India', venue: 'Chennai Trade Centre', category: 'conference', dateTime: inDays(14, 4), price: 3999, seatsAvailable: 300 },
    { code: 'SPT-003', name: 'Super Kings vs Mumbai', venue: 'MA Chidambaram Stadium', category: 'sports', dateTime: inDays(10, 14), price: 2200, seatsAvailable: 5 },
    { code: 'THR-004', name: 'The Last Mridangam', venue: 'Music Academy, Mylapore', category: 'theatre', dateTime: inDays(21, 13), price: 650, seatsAvailable: 80 },
    { code: 'MUS-005', name: 'Indie Sunday Sessions', venue: 'Alliance Française Lawn', category: 'concert', dateTime: inDays(3, 11), price: 499, seatsAvailable: 60 },
    { code: 'THR-006', name: 'Comedy Kadai Live', venue: 'Sathyam Cinemas Studio', category: 'theatre', dateTime: inDays(8, 14), price: 799, seatsAvailable: 0 },
  ] as const;

  for (const sample of samples) {
    if (!events.findByCode(sample.code)) events.create(sample);
  }
  console.log('Seeded. Admin: admin@example.com / Admin@1234   User: user@example.com / User@1234');
}

main();
