import { Link } from 'react-router-dom';
import { Sprout } from 'lucide-react';

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
      <Sprout className="text-leaf" size={48} />
      <h1 className="text-3xl font-bold text-forest">KisanSync</h1>
      <p>Smart Procurement. Less Waiting. Better Coordination.</p>
      <div className="flex flex-wrap gap-3 justify-center">
        <Link to="/login" className="rounded bg-forest text-white px-4 py-2">Farmer Login</Link>
        <Link to="/register" className="rounded bg-leaf text-white px-4 py-2">Farmer Registration</Link>
        <Link to="/officer/login" className="rounded bg-gold text-ink px-4 py-2">Officer Login</Link>
      </div>
      <p className="text-xs text-gray-500">Full landing page pending.</p>
    </div>
  );
}