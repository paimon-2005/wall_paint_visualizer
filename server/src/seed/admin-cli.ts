import { connectDatabase, disconnectDatabase } from '../config/db';
import { adminInputFromArgs, seedAdmin } from './admin';

/** CLI: npm run seed:admin -- "Admin Name" admin@example.com "StrongPass123" */
async function main(): Promise<void> {
  const input = adminInputFromArgs(process.argv);

  await connectDatabase();
  try {
    const result = await seedAdmin(input);
    console.log(`[seed] admin ${result}: ${input.email.toLowerCase()}`);
  } finally {
    await disconnectDatabase();
  }
}

main().catch(async (error: unknown) => {
  console.error('[seed] failed:', error);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
