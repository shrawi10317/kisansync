import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  centreIdSchema, queueActionSchema, machineUpdateSchema, staffSchema, capacitySchema,
} from '../validators/officerValidators.js';
import * as c from '../controllers/officerController.js';

const router = Router();
router.use(authenticate, authorize('officer'));

router.get('/centres', c.centres);
router.get('/dashboard', c.dashboard);
router.get('/bookings', c.bookings);
router.get('/queue', c.queue);
router.put('/queue/call-next', validate(centreIdSchema), c.callNext); // before '/queue/:id/status'
router.put('/queue/:id/status', validate(queueActionSchema), c.queueStatus);
router.put('/bookings/:id/arrival', c.arrival);
router.get('/machines', c.machines);
router.put('/machines/:id', validate(machineUpdateSchema), c.machineUpdate);
router.get('/staff-availability', c.staffGet);
router.put('/staff-availability', validate(staffSchema), c.staffUpdate);
router.put('/centres/:centreId/capacity', validate(capacitySchema), c.capacityUpdate);
router.post('/recalculate', validate(centreIdSchema), c.recalc); // spec's /api/queue/recalculate, officer-only

export default router;