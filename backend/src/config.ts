import dotenv from 'dotenv';
import path from 'path';

// Load .env from project root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function requireEnv(key: string, defaultValue?: string): string {
  const value = process.env[key] || defaultValue;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

const isProduction = process.env.NODE_ENV === 'production';

// In production, refuse to start without a proper JWT secret
const jwtSecret = process.env.JWT_SECRET
  || (isProduction
    ? (() => { throw new Error('JWT_SECRET must be set in production'); })()
    : 'dev-secret-change-me');

// In production, warn if still using dev default
if (isProduction && jwtSecret === 'dev-secret-change-me') {
  console.warn('⚠️  WARNING: Using default JWT_SECRET in production is insecure!');
}

export const config = {
  port: parseInt(process.env.BACKEND_PORT || '3000', 10),
  jwt: {
    secret: jwtSecret,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  database: {
    url: process.env.DATABASE_URL || 'file:./dev.db',
  },
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  },
  agent: {
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    openaiBaseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },
};
