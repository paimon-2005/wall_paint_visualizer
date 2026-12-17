import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env';

mongoose.set('strictQuery', true);
mongoose.set('sanitizeFilter', true);

let usingFallbackDns = false;

function useFallbackDns(): void {
  if (usingFallbackDns || env.dnsFallbackServers.length === 0) return;
  dns.setServers(env.dnsFallbackServers);
  usingFallbackDns = true;
  console.warn(`[db] SRV lookup failed, using fallback DNS: ${env.dnsFallbackServers.join(', ')}`);
}

/** Host part of a mongodb+srv URI, used for the SRV precheck. */
function srvHost(uri: string): string | undefined {
  const match = /^mongodb\+srv:\/\/(?:[^@/]+@)?([^/?]+)/.exec(uri);
  return match?.[1];
}

/**
 * mongodb+srv:// needs an SRV DNS lookup. Some home routers and ISPs refuse that query type.
 * The lookup is done here first, so the driver never starts a connection that fails on DNS:
 * a failed connect leaves a half open client whose late cleanup closes the live connection.
 */
async function ensureSrvResolvable(): Promise<void> {
  const host = srvHost(env.mongoUri);
  if (!host) return;

  try {
    await dns.promises.resolveSrv(`_mongodb._tcp.${host}`);
    return;
  } catch {
    useFallbackDns();
  }

  await dns.promises.resolveSrv(`_mongodb._tcp.${host}`);
}

/** Connect to MongoDB Atlas. Retries a few times because Atlas can be slow to answer cold. */
export async function connectDatabase(retries = 3): Promise<void> {
  mongoose.connection.on('disconnected', () => {
    console.warn('[db] disconnected');
  });
  mongoose.connection.on('error', (error) => {
    console.error('[db] connection error:', error.message);
  });

  await ensureSrvResolvable();

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      if (attempt > 1) await mongoose.disconnect().catch(() => undefined);

      await mongoose.connect(env.mongoUri, {
        serverSelectionTimeoutMS: 10_000,
        maxPoolSize: 10,
      });
      console.log(`[db] connected to ${mongoose.connection.name}`);
      return;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[db] attempt ${attempt}/${retries} failed: ${message}`);

      if (attempt === retries) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
    }
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 0) return;
  await mongoose.connection.close();
}
