import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ImagePlus } from 'lucide-react';
import { EMAIL_RE, PHONE_RE } from '@shared/formRules.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { Button, Field, Input, Textarea } from '../components/ui.jsx';
import AuthShell from '../components/AuthShell.jsx';

const EMPTY = { name: '', email: '', phone: '', password: '', confirm: '', description: '' };

function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = 'Organization name is too short';
  if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Enter a valid email address';
  if (!PHONE_RE.test(form.phone.trim())) errors.phone = 'Enter a valid phone number';
  if (form.password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) errors.password = 'Use at least one letter and one number';
  if (form.confirm !== form.password) errors.confirm = 'Passwords do not match';
  if (form.description.length > 1000) errors.description = 'Keep it under 1000 characters';
  return errors;
}

export default function Signup() {
  const { org, signup } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [logo, setLogo] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  if (org) return <Navigate to="/dashboard" replace />;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const pickLogo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return setErrors((er) => ({ ...er, logo: 'Choose an image file' }));
    if (file.size > 5 * 1024 * 1024) return setErrors((er) => ({ ...er, logo: 'Logo must be under 5 MB' }));
    setErrors((er) => ({ ...er, logo: undefined }));
    setLogo({ file, preview: URL.createObjectURL(file) });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = validate(form);
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    const body = new FormData();
    for (const key of ['name', 'email', 'phone', 'password', 'description']) body.append(key, form[key].trim());
    if (logo) body.append('logo', logo.file);

    setLoading(true);
    try {
      await signup(body);
      toast.success('Account created. Welcome!');
      navigate('/dashboard');
    } catch (err) {
      setFormError(err.message);
      setErrors(err.fields);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      wide
      title="Create your organization account"
      subtitle="Set up once, then create as many events as you like."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-700">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

        <div className="flex items-center gap-4">
          <label className="flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100">
            {logo ? <img src={logo.preview} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-5 w-5 text-slate-400" />}
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={pickLogo} />
          </label>
          <div className="text-sm">
            <p className="font-medium text-slate-700">Organization logo</p>
            <p className={errors.logo ? 'text-red-600' : 'text-slate-500'}>{errors.logo || 'Optional · PNG or JPG, up to 5 MB'}</p>
          </div>
        </div>

        <Field label="Organization name" htmlFor="name" required error={errors.name}>
          <Input id="name" value={form.name} onChange={set('name')} error={errors.name} placeholder="CodeCraft Community" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" htmlFor="email" required error={errors.email}>
            <Input id="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} />
          </Field>
          <Field label="Phone" htmlFor="phone" required error={errors.phone}>
            <Input id="phone" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} placeholder="+91 98765 43210" />
          </Field>
          <Field label="Password" htmlFor="password" required error={errors.password} hint="8+ characters, with a letter and a number">
            <Input id="password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} />
          </Field>
          <Field label="Confirm password" htmlFor="confirm" required error={errors.confirm}>
            <Input id="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
          </Field>
        </div>
        <Field label="Description" htmlFor="description" error={errors.description}>
          <Textarea id="description" rows={3} value={form.description} onChange={set('description')} error={errors.description} placeholder="What does your organization do?" />
        </Field>
        <Button type="submit" loading={loading} className="w-full">
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
