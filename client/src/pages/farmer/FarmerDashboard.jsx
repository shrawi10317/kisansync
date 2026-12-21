import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import PlaceholderDashboard from '../../components/PlaceholderDashboard';

export default function FarmerDashboard() {
  return (
    <PlaceholderDashboard title="Farmer Dashboard" pendingPhase="Phase 3">
      <Link
        to="/farmer/centres"
        className="inline-flex items-center gap-2 rounded bg-forest text-white px-4 py-2 font-medium mr-2"
      >
        <MapPin size={16} /> Find Procurement Centre
      </Link>
    </PlaceholderDashboard>
  );
}