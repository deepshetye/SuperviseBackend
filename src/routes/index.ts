import express from 'express';
import welcome from '@routes/welcome';
import auth from '@routes/auth';
import user from '@routes/user';
import integrations from '@routes/integrations';
import authRole from '@src/middlewares/roleAuthentication';
import subscriptions from '@routes/subscriptions';
import team from '@routes/team';

const router = express.Router();

router.use('/welcome', welcome);
router.use('/auth', auth);
router.use('/user', user, authRole);
router.use('/integrations', integrations);
router.use('/stripe', authRole, subscriptions);
router.use('/team', team);

export default router;
