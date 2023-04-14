const router = require('express').Router();

import ENV from '@config/keys';
import {
  figmaActivities,
  figmaAuth,
  figmaAuthCallback,
  figmaAuthTokenRefresh,
  githubActivities,
  githubAuth,
  githubAuthCallback,
  githubAuthTokenRefresh,
  googleAuthCallback,
  googleAuthDocs,
  googleAuthSheets,
  zoomAuth,
  zoomAuthCallback,
  zoomAuthTokenRefresh,
  zoomActivities,
  zendeskAuth,
  zendeskAuthCallback,
  zendeskActivities,
} from '@src/controllers/integrations';
import { githubWebHook } from '@src/controllers/integrations/github';
import authRole from '@src/middlewares/roleAuthentication';

router.get('/google-sheets', googleAuthSheets);
router.get('/google-docs', googleAuthDocs);
router.get('/google/callback', googleAuthCallback, (req: any, res: any) => {
  res.redirect(`${ENV.GOOGLE.CLIENT_URL}?email=${req.user.emails[0].value}`);
});

// Figma
router.get('/figma', figmaAuth);
router.get('/figma/callback', figmaAuthCallback);
router.get('/figma/refresh', figmaAuthTokenRefresh);
router.get('/figma/activities', figmaActivities);

// GitHub
router.get('/github/auth/:userId', githubAuth);
router.get('/github/callback', githubAuthCallback);
router.get('/github/refresh', githubAuthTokenRefresh); // Needs fix - Refresh token null in db since expiry is set to never in github setting
router.get('/github/activities', authRole, githubActivities);
router.post('/github/hook', githubWebHook);

//Zoom
router.get('/zoom/auth/', zoomAuth);
router.get('/zoom/callback', zoomAuthCallback);
router.get('/zoom/refresh', zoomAuthTokenRefresh);
router.get('/zoom/activities', zoomActivities);

// Zendesk
router.get('/zendesk/auth/:userId', zendeskAuth);
router.get('/zendesk/callback', zendeskAuthCallback);
router.get('/zendesk/activities', zendeskActivities);

export default router;
