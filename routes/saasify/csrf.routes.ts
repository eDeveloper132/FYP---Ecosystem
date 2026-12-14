import { Router } from 'express';
import { issueCsrfToken } from '../../middlewares/saasify-csrf.middleware.js';

const router = Router();

router.get('/token', issueCsrfToken);

export default router;
