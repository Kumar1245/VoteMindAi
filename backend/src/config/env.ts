import 'dotenv/config';
import { z } from 'zod';

function normalizeMongoUri(value: unknown): unknown {
  if (typeof value !== 'string') return value;

  const uri = value.trim();
  const schemeEnd = uri.indexOf('://');
  if (schemeEnd === -1) return uri;

  const authorityStart = schemeEnd + 3;
  const pathStart = uri.indexOf('/', authorityStart);
  const queryStart = uri.indexOf('?', authorityStart);
  const authorityEnd = [pathStart, queryStart]
    .filter((position) => position !== -1)
    .reduce((smallest, position) => Math.min(smallest, position), uri.length);
  const authority = uri.slice(authorityStart, authorityEnd);
  const credentialSeparator = authority.lastIndexOf('@');

  if (credentialSeparator === -1) return uri;

  const credentials = authority.slice(0, credentialSeparator);
  const host = authority.slice(credentialSeparator + 1);
  const normalizedCredentials = credentials.replaceAll('@', '%40');

  return `${uri.slice(0, authorityStart)}${normalizedCredentials}@${host}${uri.slice(authorityEnd)}`;
}

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.preprocess(normalizeMongoUri, z.string().min(1).optional()),
  REDIS_URL: z.string().optional(),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  JWT_ACCESS_TOKEN_SECRET: z.string().min(16).default('development-access-secret-change-me'),
  JWT_REFRESH_TOKEN_SECRET: z.string().min(16).default('development-refresh-secret-change-me'),
  GROQ_API_KEY: z.string().optional(),
  GROQ_BASE_URL: z.string().url().default('https://api.groq.com/openai/v1'),
  GROQ_MODEL: z.string().default('llama-3.3-70b-versatile'),
  GOOGLE_MAPS_API_KEY: z.string().optional(),
  NEWSDATA_API_KEY: z.string().optional(),
  NEWSDATA_BASE_URL: z.string().url().default('https://newsdata.io/api/1'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Environment validation failed:');
  parsed.error.errors.forEach((err) => {
    console.error(`  - ${err.path.join('.')}: ${err.message}`);
  });
  throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
}

if (parsed.data.NODE_ENV === 'production' && (!parsed.data.MONGODB_URI || !parsed.data.REDIS_URL)) {
  throw new Error('MONGODB_URI and REDIS_URL are required in production');
}

console.log('✅ Environment loaded:');
console.log(`  - NODE_ENV: ${parsed.data.NODE_ENV}`);
console.log(`  - PORT: ${parsed.data.PORT}`);
console.log(`  - GROQ_API_KEY: ${parsed.data.GROQ_API_KEY ? '✓ Set' : '✗ Not set'}`);
console.log(`  - GROQ_BASE_URL: ${parsed.data.GROQ_BASE_URL}`);
console.log(`  - GROQ_MODEL: ${parsed.data.GROQ_MODEL}`);
console.log(`  - GOOGLE_MAPS_API_KEY: ${parsed.data.GOOGLE_MAPS_API_KEY ? '✓ Set' : '✗ Not set'}`);
console.log(`  - NEWSDATA_API_KEY: ${parsed.data.NEWSDATA_API_KEY ? '✓ Set' : '✗ Not set'}`);

export const env = parsed.data;
