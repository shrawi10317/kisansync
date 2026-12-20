import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { registerSchema, loginSchema } from '../auth/validators.js';
import {
  registerFarmer,
  loginFarmer,
  loginOfficer,
  loginAdmin,
  me,
  logout,
} from '../controllers/authController.js';

const router = Router();

router.post('/register', validate(registerSchema), registerFarmer);
router.post('/login', validate(loginSchema), loginFarmer);
router.post('/officer/login', validate(loginSchema), loginOfficer);
router.post('/admin/login', validate(loginSchema), loginAdmin);
router.get('/me', authenticate, me);
router.post('/logout', authenticate, logout);

export default router;