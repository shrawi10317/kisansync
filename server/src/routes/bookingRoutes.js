import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { createBookingSchema, cancelBookingSchema } from '../validators/bookingValidators.js';
import { listCrops, slots, create, cancel, mine, getOne } from '../controllers/bookingController.js';

const router = Router();

router.use(authenticate, authorize('farmer'));

router.get('/crops', listCrops);
router.get('/centres/:id/slots', slots);
router.get('/bookings', mine);
router.post('/bookings', validate(createBookingSchema), create);
router.get('/bookings/:id', getOne);
router.post('/bookings/:id/cancel', validate(cancelBookingSchema), cancel);

export default router;