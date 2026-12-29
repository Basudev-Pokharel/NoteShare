import { faker } from '@faker-js/faker';
import bcrypt from 'bcryptjs';
import { sql } from '../db.js';

interface SeededUser {
  id: string;
  email: string;
  display_name: string;
}

export async function seedUsers(): Promise<SeededUser[]> {
  const passwordHash = await bcrypt.hash('password123', 12);

  const users: SeededUser[] = [];

  for (let i = 0; i < 10; i++) {
    const [user] = await sql`
      INSERT INTO users (email, password_hash, display_name)
      VALUES (
        ${faker.internet.email().toLowerCase()},
        ${passwordHash},
        ${faker.person.fullName()}
      )
      RETURNING id, email, display_name
    `;

    users.push(user as SeededUser);
  }

  return users;
}