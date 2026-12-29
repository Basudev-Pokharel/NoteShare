import { sql } from '../db.js';
import { seedUsers } from './user.seeder.js';
import { seedNotes } from './note.seeder.js';

async function seed() {
  try {
    const users = await seedUsers();

    await seedNotes(users);

    console.log('10 users and 100 notes created!');
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exitCode = 1;
  } finally {
    await sql.end();
  }
}

seed();