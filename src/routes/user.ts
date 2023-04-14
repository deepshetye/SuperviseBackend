import {
  createUserWaitlist,
  getUser,
  getUserCommits,
  getUserRevisions,
} from '@controllers/user/user';

const router = require('express').Router();

router.get('/get', getUser);
router.get('/get-revisions', getUserRevisions);
router.get('/get-commits/:file_id', getUserCommits);

router.post('/waitlist/create', createUserWaitlist);

export default router;
