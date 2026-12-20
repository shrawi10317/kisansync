import { User, FarmerProfile } from '../models/index.js';
import { signToken } from '../auth/token.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

function isEmail(value) {
  return value.includes('@');
}

export const registerFarmer = asyncHandler(async (req, res) => {
  const { name, mobile, email, password, address, state, district, village, pinCode, farmerRefNumber } = req.body;

  // Friendly duplicate checks (unique indexes remain the real safeguard)
  const duplicateUser = await User.findOne({
    $or: [{ mobile }, ...(email ? [{ email }] : [])],
  });
  if (duplicateUser) {
    throw new ApiError(409, 'An account with this mobile number or email already exists');
  }

  const user = await User.create({ name, mobile, email, password, role: 'farmer' });

  try {
    await FarmerProfile.create({
      user: user._id,
      address,
      state,
      district,
      village,
      pinCode,
      farmerRefNumber,
    });
  } catch (err) {
    // Roll back the user so we never leave an account without a profile
    await User.deleteOne({ _id: user._id });
    if (err.code === 11000) {
      throw new ApiError(409, 'This farmer reference number is already registered');
    }
    throw err;
  }

  const token = signToken(user);
  res.status(201).json({
    success: true,
    message: 'Registration successful',
    token,
    user,
  });
});

// Builds a login handler that only accepts the given role
function loginForRole(role) {
  return asyncHandler(async (req, res) => {
    const { identifier, password } = req.body;

    const query = isEmail(identifier)
      ? { email: identifier.toLowerCase() }
      : { mobile: identifier };

    const user = await User.findOne({ ...query, role }).select('+password');

    // Same message for unknown user and wrong password
    const valid = user && (await user.comparePassword(password));
    if (!valid) throw new ApiError(401, 'Invalid credentials');

    if (!user.isActive) {
      throw new ApiError(403, 'Account is deactivated or suspended');
    }

    user.lastLoginAt = new Date();
    await user.save();

    res.json({
      success: true,
      message: 'Login successful',
      token: signToken(user),
      user,
    });
  });
}

export const loginFarmer = loginForRole('farmer');
export const loginOfficer = loginForRole('officer');
export const loginAdmin = loginForRole('admin');

export const me = asyncHandler(async (req, res) => {
  const profile =
    req.user.role === 'farmer'
      ? await FarmerProfile.findOne({ user: req.user._id }).lean()
      : null;
  res.json({ success: true, user: req.user, profile });
});

export const logout = asyncHandler(async (req, res) => {
  // JWTs are stateless: the client discards the token.
  res.json({ success: true, message: 'Logged out' });
});