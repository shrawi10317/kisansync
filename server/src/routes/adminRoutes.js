import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  createCentreSchema,
  updateCentreSchema,
  addMachineSchema,
} from '../validators/centreValidators.js';
import {
  listCentres,
  createCentre,
  updateCentre,
  deactivateCentre,
  addMachine,
} from '../controllers/adminCentreController.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/centres', listCentres);
router.post('/centres', validate(createCentreSchema), createCentre);
router.put('/centres/:id', validate(updateCentreSchema), updateCentre);
router.delete('/centres/:id', deactivateCentre);
router.post('/centres/:id/machines', validate(addMachineSchema), addMachine);

export default router;