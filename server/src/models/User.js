import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const ROLES = ['farmer', 'officer', 'admin'];
export const MOBILE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema({
 
     name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    mobile: {
      type: String,
      trim: true,
      match: [MOBILE_REGEX, 'Enter a valid 10-digit Indian mobile number'],
      unique: true,
      sparse: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [EMAIL_REGEX, 'Enter a valid email address'],
      unique: true,
      sparse: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ROLES,
      required: true,
      index: true,
    },
    isActive: { type: Boolean, default: true },
    suspensionReason: { type: String, trim: true, maxlength: 300 },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }

);

userSchema.pre('validate', function () {
  if (!this.mobile && !this.email) {
    this.invalidate('mobile', 'Either mobile number or email is required');
  }
  if (this.role === 'farmer' && !this.mobile) {
    this.invalidate('mobile', 'Mobile number is required for farmers');
  }
});

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

// Never expose the password hash through JSON responses
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('User', userSchema);