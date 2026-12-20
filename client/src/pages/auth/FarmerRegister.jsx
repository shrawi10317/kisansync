import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const INITIAL = {
  name: '', mobile: '', email: '', password: '', confirmPassword: '',
  address: '', state: '', district: '', village: '', pinCode: '', farmerRefNumber: '',
};

function validate(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Full name is required';
  if (!/^[6-9]\d{9}$/.test(f.mobile.trim())) e.mobile = 'Enter a valid 10-digit mobile number';
  if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email address';
  if (f.password.length < 8 || !/[a-z]/.test(f.password) || !/[A-Z]/.test(f.password) || !/\d/.test(f.password))
    e.password = 'At least 8 characters with uppercase, lowercase and a number';
  if (f.password !== f.confirmPassword) e.confirmPassword = 'Passwords do not match';
  if (f.address.trim().length < 3) e.address = 'Address is required';
  if (f.state.trim().length < 2) e.state = 'State is required';
  if (f.district.trim().length < 2) e.district = 'District is required';
  if (f.village.trim().length < 2) e.village = 'Village is required';
  if (!/^[1-9]\d{5}$/.test(f.pinCode.trim())) e.pinCode = 'Enter a valid 6-digit PIN code';
  return e;
}

const FIELDS = [
  { name: 'name', label: 'Full name', type: 'text' },
  { name: 'mobile', label: 'Mobile number', type: 'tel' },
  { name: 'email', label: 'Email (optional)', type: 'email' },
  { name: 'password', label: 'Password', type: 'password' },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password' },
  { name: 'address', label: 'Address', type: 'text' },
  { name: 'state', label: 'State', type: 'text' },
  { name: 'district', label: 'District', type: 'text' },
  { name: 'village', label: 'Village', type: 'text' },
  { name: 'pinCode', label: 'PIN code', type: 'text' },
  { name: 'farmerRefNumber', label: 'Farmer reference number (optional)', type: 'text' },
];

export default function FarmerRegister() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      await register(form);
      navigate('/farmer', { replace: true });
    } catch (err) {
      setServerError(err.response?.data?.message || 'Could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-2xl bg-white rounded-xl shadow p-6 space-y-4">
        <h1 className="text-2xl font-bold text-forest text-center">Farmer Registration</h1>

        {serverError && (
          <div role="alert" className="rounded bg-red-50 border border-red-200 text-red-700 text-sm p-3">
            {serverError}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <label key={f.name} className="block text-sm font-medium">
              {f.label}
              <input
                name={f.name}
                type={f.type}
                value={form[f.name]}
                onChange={handleChange}
                className="mt-1 w-full rounded border border-gray-300 p-2"
              />
              {errors[f.name] && <span className="text-xs text-red-600">{errors[f.name]}</span>}
            </label>
          ))}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded bg-forest text-white py-2 font-medium hover:opacity-90 disabled:opacity-60"
        >
          {submitting ? 'Creating account...' : 'Register'}
        </button>

        <p className="text-sm text-center">
          Already registered? <Link to="/login" className="text-forest underline">Login</Link>
        </p>
      </form>
    </div>
  );
}