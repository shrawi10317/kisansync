import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { listAll, nearby, getOne, getAvailability } from '../controllers/centreController.js';

const router = Router();

router.use(authenticate); // any logged-in role may view centres

router.get('/', listAll);
router.get('/nearby', nearby); // must stay before '/:id'
router.get('/:id', getOne);
router.get('/:id/availability', getAvailability);

export default router;