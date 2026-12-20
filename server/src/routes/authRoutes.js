import { Router } from 'express';
import validate from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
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

// DEVELOPMENT-ONLY role checks, to be removed after Phase 2
if (process.env.NODE_ENV !== 'production') {
  const roleCheck = (role) => (req, res) =>
    res.json({ success: true, message: `Access granted to ${role} route`, role: req.user.role });

  router.get('/role-check/farmer', authenticate, authorize('farmer'), roleCheck('farmer'));
  router.get('/role-check/officer', authenticate, authorize('officer'), roleCheck('officer'));
  router.get('/role-check/admin', authenticate, authorize('admin'), roleCheck('admin'));
}

export default router;