const router = require('express').Router();

import {
  CreateSubscription,
  getAllSubscriptions,
  getCurrentUserSubscription,
} from '@src/controllers/subscriptions';

router.post('/subscribe', CreateSubscription);
router.get('/subscriptions', getAllSubscriptions);
router.get('/user/subscription', getCurrentUserSubscription);

export default router;
