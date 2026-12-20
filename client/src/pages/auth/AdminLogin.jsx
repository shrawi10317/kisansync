import LoginForm from '../../components/LoginForm';

export default function AdminLogin() {
  return (
    <LoginForm
      role="admin"
      title="Administrator Login"
      subtitle="System administrators only"
      identifierLabel="Administrator email"
      links={[{ to: '/', label: 'Back to home' }]}
    />
  );
}