import express from 'express';
const router = express.Router();
// import { Message } from '../controllers/welcome';

import Message from '@controllers/welcome/message'; /// --> direct importing the controller function

router.get('/message', Message);

export default router;
