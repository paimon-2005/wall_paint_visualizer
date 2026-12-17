import { connectDatabase, disconnectDatabase } from '../config/db';
import { adminInputFromArgs, seedAdmin } from './admin';
import { seedCatalog } from './catalog';

/** CLI: npm run seed:all -- "Admin Name" admin@example.com "StrongPass123" */
async function main(): Promise<void> {
  const admin = adminInputFromArgs(process.argv);

  await connectDatabase();
  try {
    const adminResult = await seedAdmin(admin);
    const catalog = await seedCatalog();
    console.log(`[seed] admin ${adminResult}: ${admin.email.toLowerCase()}`);
    console.log(`[seed] catalog ready: ${catalog.colors} colours, ${catalog.patterns} patterns`);
  } finally {
    await disconnectDatabase();
  }
}

main().catch(async (error: unknown) => {
  console.error('[seed] failed:', error);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
