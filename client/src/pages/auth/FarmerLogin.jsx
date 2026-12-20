import LoginForm from '../../components/LoginForm';

export default function FarmerLogin() {
  return (
    <LoginForm
      role="farmer"
      title="Farmer Login"
      subtitle="Sign in to book and track procurement"
      identifierLabel="Mobile number or email"
      links={[{ to: '/register', label: 'New farmer? Register here' }]}
    />
  );
}