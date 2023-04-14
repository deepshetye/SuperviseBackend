import 'module-alias/register';
import express from 'express';
import { Request, Response } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import passport from 'passport';

import { integrationCallback } from '@helpers/integrations';

const app = express();

//dotenv
import AppRoutes from '@routes/index';
import ENV from '@config/keys';
import connectDB from '@config/connectDB';
import { Strategy } from 'passport-google-oauth20';
import session from 'express-session';
import cron from 'node-cron';

//redis
import { createClient } from 'redis';
import {
  checkFileChanges,
  checkNewFiles,
} from '@src/crons/integrations/google';

import { LocalStorage } from 'node-localstorage';
export const localStorage = new LocalStorage('./scratch');

//middlewares
app.use(
  morgan(':method :url :status - :response-time ms - :res[content-length]')
); // http logger
app.use(cors());
app.use(express.json());

app.use(
  session({
    secret: 'gha23hac@#(!#(',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: true },
  })
);
app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser(function (user, cb) {
  cb(null, user);
});

passport.deserializeUser(function (obj, cb) {
  return cb(null, obj as any);
});

passport.use(
  new Strategy(
    {
      clientID: ENV.GOOGLE.CLIENT_ID || '',
      clientSecret: ENV.GOOGLE.CLIENT_SECRET || '',
      callbackURL: `${ENV.SERVER_URL}/integrations/google/callback`,
      passReqToCallback: true,
    },
    integrationCallback
  )
);

const dateDeployed = `${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`;
app.get('/', (req: Request, res: Response) => {
  res.send(
    `Welcome to supervise API (${process.env.NODE_ENV})  LDA : ${dateDeployed}`
  );
});

app.use('/api/v1/', AppRoutes);

app.listen(ENV.PORT, () => {
  console.log(`[INFO]:Supervise API is running on port ${ENV.PORT}`);
  console.log(`[INFO]:This is ${process.env.NODE_ENV} mode`);
  console.log(`[INFO]:Mode : ${ENV.ENVIRONMENT}`);

  connectDB();
});

// crons here
cron.schedule('*/10 * * * * *', checkFileChanges);

// run every 10 seconds

//Cron to check if user created new files
// cron.schedule('*/10 * * * * *', checkNewFiles);
cron.schedule('0 */20 * * * *', checkNewFiles);
