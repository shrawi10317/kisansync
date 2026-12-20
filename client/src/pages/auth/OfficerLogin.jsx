import LoginForm from '../../components/LoginForm';

export default function OfficerLogin() {
  return (
    <LoginForm
      role="officer"
      title="Officer Login"
      subtitle="Procurement centre officials only"
      identifierLabel="Official email or mobile number"
      links={[{ to: '/', label: 'Back to home' }]}
    />
  );
}