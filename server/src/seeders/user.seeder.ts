import { faker } from '@faker-js/faker';
import bcrypt from 'bcryptjs';
import { sql } from '../db.js';

export async function seedUsers() {
  const passwordHash = await bcrypt.hash('password123', 12);

  const users = [];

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

    users.push(user);
  }

  return users;
}