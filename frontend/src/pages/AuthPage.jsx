import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Card from '../components/Card';
import PageHeader from '../components/PageHeader';
import { ErrorState } from '../components/PageState';
import FormField from '../components/FormField';

const COPY = {
  login: { title: 'Sign in', description: 'Access your resume profile and job applications.', submit: 'Sign in', alt: ["Don't have an account?", '/register', 'Create one'] },
  register: { title: 'Create your account', description: 'Save your resume profile and track your job search in one place.', submit: 'Create account', alt: ['Already have an account?', '/login', 'Sign in'] },
};

/** Sign-in and sign-up share one form; `mode` selects the fields and the API call. */
export default function AuthPage({ mode }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const copy = COPY[mode];

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  function validate() {
    const next = {};
    if (mode === 'register' && !form.name.trim()) next.name = 'Name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (mode === 'register' && form.password.length < 8) next.password = 'Use at least 8 characters.';
    if (mode === 'login' && !form.password) next.password = 'Password is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      if (mode === 'register') await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      else await login({ email: form.email.trim(), password: form.password });
      navigate(location.state?.from ?? '/', { replace: true });
    } catch (err) {
      if (err.code === 'VALIDATION_ERROR' && Array.isArray(err.details)) {
        setErrors(Object.fromEntries(err.details.map((d) => [d.path, d.message])));
      } else {
        setSubmitError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto mt-4 max-w-md sm:mt-10">
      <Card>
        <PageHeader title={copy.title} description={copy.description} />
        <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
          {submitError && <ErrorState>{submitError}</ErrorState>}
          {mode === 'register' && <FormField id="name" label="Full name" autoComplete="name" value={form.name} onChange={update('name')} error={errors.name} />}
          <FormField id="email" label="Email" type="email" autoComplete="email" value={form.email} onChange={update('email')} error={errors.email} />
          <FormField
            id="password"
            label="Password"
            type="password"
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            value={form.password}
            onChange={update('password')}
            hint={mode === 'register' && !errors.password ? 'Use at least 8 characters.' : undefined}
            error={errors.password}
          />
          <Button type="submit" pending={submitting} className="w-full">
            {copy.submit}
          </Button>
        </form>
        <p className="mt-6 border-t border-divider pt-4 text-center text-sm text-secondary">
          {copy.alt[0]}{' '}
          <Link to={copy.alt[1]} state={location.state} className="font-semibold text-primary underline underline-offset-2">
            {copy.alt[2]}
          </Link>
        </p>
      </Card>
    </div>
  );
}
