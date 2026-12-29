import { faker } from '@faker-js/faker';
import { sql } from '../db.js';

export async function seedNotes(users: { id: string }[]) {
  const visibilityOptions = ['public', 'private', 'link'] as const;

  for (const user of users) {
    for (let i = 0; i < 10; i++) {
      const visibility = faker.helpers.arrayElement(visibilityOptions);

      await sql`
        INSERT INTO notes (
          owner_id,
          title,
          body,
          visibility
        )
        VALUES (
          ${user.id},
          ${faker.lorem.sentence()},
          ${faker.lorem.paragraphs(3)},
          ${visibility}
        )
      `;
    }
  }
}