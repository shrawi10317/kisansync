import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./routes/ProtectedRoute";
// import Landing from './pages/home/HomePage';
import FarmerLogin from "./pages/auth/FarmerLogin";
import FarmerRegister from "./pages/auth/FarmerRegister";
import OfficerLogin from "./pages/auth/OfficerLogin";
import AdminLogin from "./pages/auth/AdminLogin";
import FarmerDashboard from "./pages/farmer/FarmerDashboard";
import OfficerDashboard from "./pages/officer/OfficerDashboard";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminCentres from "./pages/admin/AdminCentres";
import FarmerCentreDetails from "./pages/farmer/FarmerCentreDetails";
import FarmerCentres from "./pages/farmer/FarmerCentres";
import HomePage from "./pages/home/HomePage";
import FarmerBook from "./pages/farmer/FarmerBook";
import FarmerBookings from "./pages/farmer/FarmerBookings";
import FarmerToken from "./pages/farmer/FarmerToken";
import OfficerLayout from "./layouts/OfficerLayout";
import OfficerBookings from "./pages/officer/OfficerBookings";
import OfficerQueue from "./pages/officer/OfficerQueue";
import OfficerCapacity from "./pages/officer/OfficerCapacity";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<FarmerLogin />} />
      <Route path="/register" element={<FarmerRegister />} />
      <Route path="/officer/login" element={<OfficerLogin />} />
      <Route path="/admin/login" element={<AdminLogin />} />

      <Route
        path="/farmer"
        element={
          <ProtectedRoute role="farmer">
            <FarmerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/officer"
        element={
          <ProtectedRoute role="officer">
            <OfficerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute role="admin">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/centres"
        element={
          <ProtectedRoute role="admin">
            <AdminCentres />
          </ProtectedRoute>
        }
      />
      <Route
        path="/farmer/centres"
        element={
          <ProtectedRoute role="farmer">
            <FarmerCentres />
          </ProtectedRoute>
        }
      />
      <Route
        path="/farmer/centres/:id"
        element={
          <ProtectedRoute role="farmer">
            <FarmerCentreDetails />
          </ProtectedRoute>
        }
      />
      <Route
        path="/farmer/book/:centreId"
        element={
          <ProtectedRoute role="farmer">
            <FarmerBook />
          </ProtectedRoute>
        }
      />
      <Route
        path="/farmer/bookings"
        element={
          <ProtectedRoute role="farmer">
            <FarmerBookings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/farmer/bookings/:id"
        element={
          <ProtectedRoute role="farmer">
            <FarmerToken />
          </ProtectedRoute>
        }
      />
      <Route
        path="/officer"
        element={
          <ProtectedRoute role="officer">
            <OfficerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<OfficerDashboard />} />
        <Route path="bookings" element={<OfficerBookings />} />
        <Route path="queue" element={<OfficerQueue />} />
        <Route path="capacity" element={<OfficerCapacity />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
