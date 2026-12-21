import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import PlaceholderDashboard from '../../components/PlaceholderDashboard';

export default function AdminDashboard() {
  return (
    <PlaceholderDashboard title="Administrator Dashboard" pendingPhase="Phase 6">
      <Link
        to="/admin/centres"
        className="inline-flex items-center gap-2 rounded bg-forest text-white px-4 py-2 font-medium mr-2"
      >
        <MapPin size={16} /> Manage Procurement Centres
      </Link>
    </PlaceholderDashboard>
  );
}