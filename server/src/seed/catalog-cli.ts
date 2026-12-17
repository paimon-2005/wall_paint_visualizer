import { connectDatabase, disconnectDatabase } from '../config/db';
import { seedCatalog } from './catalog';

/** CLI: npm run seed:catalog */
async function main(): Promise<void> {
  await connectDatabase();
  try {
    const result = await seedCatalog();
    console.log(`[seed] catalog ready: ${result.colors} colours, ${result.patterns} patterns`);
  } finally {
    await disconnectDatabase();
  }
}

main().catch(async (error: unknown) => {
  console.error('[seed] failed:', error);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
