import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

function AuthForm({ title, subtitle, fields, submitLabel, onSubmit, footer }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSubmit(values);
      navigate('/');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md">
      <h1 className="font-display text-3xl font-extrabold">{title}</h1>
      <p className="mt-1 text-ink/70">{subtitle}</p>
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-xl bg-white p-6 ring-1 ring-ink/10">
        {fields.map(({ id, label, ...rest }) => (
          <div key={id}>
            <label htmlFor={id} className="label">{label}</label>
            <input id={id} className="field" required onChange={(e) => setValues((v) => ({ ...v, [id]: e.target.value }))} {...rest} />
          </div>
        ))}
        {error && <p className="text-sm font-medium text-brick" role="alert">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : submitLabel}</button>
      </form>
      <p className="mt-4 text-center text-sm text-ink/70">{footer}</p>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  return (
    <AuthForm
      title="Welcome back"
      subtitle="Log in to see what's on and manage your tickets."
      submitLabel="Log in"
      onSubmit={login}
      fields={[
        { id: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
        { id: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
      ]}
      footer={<>New here? <Link className="font-semibold underline" to="/register">Create an account</Link></>}
    />
  );
}

export function Register() {
  const { register } = useAuth();
  return (
    <AuthForm
      title="Create your account"
      subtitle="It takes a minute, then you can book any upcoming event."
      submitLabel="Create account"
      onSubmit={register}
      fields={[
        { id: 'name', label: 'Full name', autoComplete: 'name' },
        { id: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
        { id: 'password', label: 'Password (8+ characters)', type: 'password', minLength: 8, autoComplete: 'new-password' },
      ]}
      footer={<>Already registered? <Link className="font-semibold underline" to="/login">Log in</Link></>}
    />
  );
}
