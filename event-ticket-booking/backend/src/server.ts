import fs from 'fs';
import path from 'path';
import { createApp } from './app';
import { config } from './config';
import { openDatabase } from './db';

fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
const db = openDatabase(config.dbFile);

createApp({ db, jwtSecret: config.jwtSecret }).listen(config.port, () => {
  console.log(`Ticket booking API listening on http://localhost:${config.port}`);
});
