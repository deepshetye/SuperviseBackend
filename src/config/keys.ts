//all env keys will be available
import dotenv from 'dotenv';
dotenv.config({ path: `.env.${process.env.NODE_ENV}` });

export default {
  ENVIRONMENT: process.env.ENVIRONMENT,
  PORT: process.env.PORT || 6000,
  SERVER_URL: process.env.SERVER_URL || 'http://localhost:4500',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:3000',
  REDIS_PORT: process.env.REDIS_PORT,
  REDIS_HOST: process.env.REDIS_HOST,
  GITHUB: {
    CLIENT_ID: process.env.GITHUB_CLIENT_ID,
    CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET,
  },
  DATABASE: {
    URL: process.env.MONGODB_URL || 'test_DB',
  },
  GOOGLE: {
    CLIENT_ID: process.env.CLIENT_ID || 'test_client_id',
    CLIENT_SECRET: process.env.CLIENT_SECRET,
    CLIENT_URL: process.env.CLIENT_URL || 'test_client_url',
  },
  SUPABASE: {
    URL: process.env.SUPABASE_URL || 'test_supabase_url',
    KEY: process.env.SUPABASE_APP_ANON_KEY || 'test_supabase_key',
  },
};
