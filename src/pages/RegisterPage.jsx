import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import Checkbox from '../components/common/Checkbox';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import AuthLayout, { AuthSlip } from '../components/auth/AuthLayout';
import { Alert } from '../components/ui/primitives';
import { buttonClass } from '../components/common/buttonStyles';
import { ACADEMIC_YEARS } from '../utils/profile';
import { COURSES, ALLOWED_EMAIL_HINT, EMAIL_PLACEHOLDER, isValidCollegeEmail } from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { mapFirebaseAuthError } from '../services/authService';

const STRENGTH = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];

/** 0 to 4: length, mixed case, a number, a symbol. */
const passwordScore = (pwd) => [pwd.length >= 8, /[A-Z]/.test(pwd) && /[a-z]/.test(pwd), /[0-9]/.test(pwd), /[^A-Za-z0-9]/.test(pwd)].filter(Boolean).length;

const PasswordStrength = ({ password }) => {
  const score = passwordScore(password);
  return (
    <div>
      <div className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => <span key={n} className={`h-1.5 flex-1 rounded-sm ${n <= Math.max(score, 1) ? 'bg-ink' : 'bg-line'}`} />)}
      </div>
      <p className="mt-1.5 text-[15px] text-muted" role="status">
        Password strength: <span className="font-semibold text-ink">{STRENGTH[score]}</span>
      </p>
    </div>
  );
};

const validate = (form) => {
  const errors = {};
  if (!form.fullName.trim()) errors.fullName = 'Full name is required';
  else if (form.fullName.trim().length < 2) errors.fullName = 'Please enter your full name';

  if (!form.email.trim()) errors.email = 'College email is required';
  else if (!form.email.includes('@')) errors.email = 'Please enter a valid email address';
  else if (!isValidCollegeEmail(form.email)) errors.email = `Use your college email. It must end in ${ALLOWED_EMAIL_HINT}`;

  if (!form.password) errors.password = 'Password is required';
  else if (form.password.length < 6) errors.password = 'Password must be at least 6 characters long';

  if (!form.confirmPassword) errors.confirmPassword = 'Type your password again';
  else if (form.password !== form.confirmPassword) errors.confirmPassword = 'Passwords do not match';

  if (!form.agreeTerms) errors.agreeTerms = 'Please confirm that you are a student';
  return errors;
};

const RegisterPage = () => {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    course: COURSES[0],
    yearSemester: ACADEMIC_YEARS[2],
    password: '',
    confirmPassword: '',
    agreeTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [failed, setFailed] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [done, setDone] = useState(false);
  const formRef = useRef(null);
  const { register } = useAuth();
  const navigate = useNavigate();
  const name = form.fullName.trim().split(/\s+/)[0];

  const change = (e) => {
    const { name: field, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [field]: type === 'checkbox' ? checked : value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setFailed('');
  };

  const submit = async (e) => {
    e.preventDefault();
    setFailed('');
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) {
      // Take people to the first thing to fix.
      requestAnimationFrame(() => formRef.current?.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }

    setIsLoading(true);
    try {
      // Create Firebase Auth account and send verification email (profile created after verification)
      const result = await register(form.email, form.password, {
        fullName: form.fullName,
        course: form.course,
        year: form.yearSemester,
      });
      if (result?.requiresVerification) {
        navigate('/verify-email', { replace: true });
      } else {
        setDone(true);
        setTimeout(() => navigate('/dashboard'), 1000);
      }
    } catch (err) {
      console.error('Registration error:', err);
      setFailed(mapFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  if (done) {
    return (
      <AuthLayout title={`Welcome, ${name}`} intro="Your account is ready. Opening your home page…" aside={<AuthSlip title={`${name}’s swap slip`} get="What you want to learn" give="What you can teach" />}>
        <Link to="/dashboard" className={buttonClass({ size: 'lg' })}>Go to your home</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create your account"
      intro="You need a college email. It’s free."
      aside={(
        <AuthSlip
          title={name ? `${name}’s swap slip` : 'Your swap slip'}
          get="What you want to learn"
          give="What you can teach"
          note="You fill this in right after you verify your email. Then you see who fits both ways."
        />
      )}
    >
      {failed && <Alert tone="bad" title="Couldn’t create your account" className="mb-5">{failed}</Alert>}

      <form ref={formRef} onSubmit={submit} noValidate className="space-y-5">
        <Input label="Full name" id="reg-fullName" name="fullName" autoComplete="name" value={form.fullName} onChange={change} error={errors.fullName} />
        <Input
          label="College email"
          id="reg-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder={EMAIL_PLACEHOLDER}
          value={form.email}
          onChange={change}
          error={errors.email}
          helperText={`Must end in ${ALLOWED_EMAIL_HINT}`}
        />
        <div className="grid gap-5 sm:grid-cols-[1.9fr_1fr]">
          <Select label="Course" id="reg-course" name="course" value={form.course} onChange={change} options={COURSES} />
          <Select label="Year" id="reg-yearSemester" name="yearSemester" value={form.yearSemester} onChange={change} options={ACADEMIC_YEARS} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Password" id="reg-password" name="password" type="password" autoComplete="new-password" showPasswordToggle value={form.password} onChange={change} error={errors.password} helperText="At least 6 characters" />
          <Input label="Password again" id="reg-confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" showPasswordToggle value={form.confirmPassword} onChange={change} error={errors.confirmPassword} />
        </div>
        {form.password && <PasswordStrength password={form.password} />}
        <Checkbox id="reg-agreeTerms" name="agreeTerms" label="I confirm that I am a currently enrolled student." checked={form.agreeTerms} onChange={change} error={errors.agreeTerms} />
        <Button type="submit" size="lg" loading={isLoading} className="w-full">Create student account</Button>
      </form>

      <p className="mt-6 text-lg">
        Already registered? <Link to="/login" className="text-link inline-block py-2">Sign in</Link>
      </p>
    </AuthLayout>
  );
};

export default RegisterPage;
