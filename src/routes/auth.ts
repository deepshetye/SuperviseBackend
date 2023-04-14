const router = require('express').Router();

import { signin, signup } from '@src/controllers/auth';

router.post('/signup', signup);
router.post('/signin', signin);

export default router;
