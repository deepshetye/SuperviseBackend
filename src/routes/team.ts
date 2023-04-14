import { getTeam, getTeamMember, getTeamMemberRevisions } from "@src/controllers/team/team";

const router = require('express').Router();

router.get('/get', getTeam);
router.get('/get-member/:id', getTeamMember);
router.get('/get-member-revisions/:id', getTeamMemberRevisions);
export default router;
