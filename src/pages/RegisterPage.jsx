import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  User, 
  Mail, 
  Lock, 
  GraduationCap, 
  CheckCircle2, 
  AlertCircle, 
  Repeat, 
  ArrowRight
} from 'lucide-react';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import PublicLayout from '../layouts/PublicLayout';
import { 
  COLLEGE_NAME, 
  MCC_COURSES, 
  ALLOWED_EMAIL_DOMAIN, 
  isValidMccEmail 
} from '../utils/constants';
import { useAuth } from '../context/AuthContext';
import { mapFirebaseAuthError } from '../services/authService';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    course: MCC_COURSES[0],
    yearSemester: '3rd Year (Sem 5-6)',
    password: '',
    confirmPassword: '',
    agreeTerms: false,
  });

  const [errors, setErrors] = useState({});
  const [firebaseError, setFirebaseError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [registeredSuccess, setRegisteredSuccess] = useState(false);
  
  const { register } = useAuth();
  const navigate = useNavigate();

  // Password strength calculation
  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: '', color: '', text: '' };
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

    switch (score) {
      case 1:
        return { score: 25, label: 'Weak', color: 'bg-rose-500', text: 'text-rose-600' };
      case 2:
        return { score: 50, label: 'Fair', color: 'bg-amber-500', text: 'text-amber-600' };
      case 3:
        return { score: 75, label: 'Good', color: 'bg-sky-500', text: 'text-sky-600' };
      case 4:
        return { score: 100, label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-600' };
      default:
        return { score: 15, label: 'Very Weak', color: 'bg-rose-400', text: 'text-rose-500' };
    }
  };

  const strength = getPasswordStrength(formData.password);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    // Clear field-specific validation error
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (firebaseError) {
      setFirebaseError('');
    }
  };

  const validate = () => {
    const newErrors = {};

    // 1. Validate full name
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    } else if (formData.fullName.trim().length < 2) {
      newErrors.fullName = 'Please enter your complete full name';
    }

    // 2. Validate college email (Mount Carmel College domain check)
    if (!formData.email.trim()) {
      newErrors.email = 'College email is required';
    } else if (!formData.email.includes('@')) {
      newErrors.email = 'Please enter a valid email address';
    } else if (!isValidMccEmail(formData.email)) {
      newErrors.email = `Registration restricted to Mount Carmel College emails (${ALLOWED_EMAIL_DOMAIN})`;
    }

    // 3. Validate course
    if (!formData.course) {
      newErrors.course = 'Please select your academic course';
    }

    // 4. Validate year/semester
    if (!formData.yearSemester) {
      newErrors.yearSemester = 'Please select your year / semester';
    }

    // 5. Validate password
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters long';
    }

    // 6. Validate confirm password
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // 7. Validate agreement checkbox
    if (!formData.agreeTerms) {
      newErrors.agreeTerms = 'You must agree to Mount Carmel College collaboration guidelines';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFirebaseError('');

    if (!validate()) return;

    setIsLoading(true);

    try {
      // Create Firebase Auth account and send verification email (profile created after verification)
      const result = await register(formData.email, formData.password, {
        fullName: formData.fullName,
        course: formData.course,
        year: formData.yearSemester,
      });

      if (result?.requiresVerification) {
        navigate('/verify-email', { replace: true });
      } else {
        setRegisteredSuccess(true);
        setTimeout(() => {
          navigate('/dashboard');
        }, 1000);
      }
    } catch (err) {
      console.error('Registration error:', err);
      setFirebaseError(mapFirebaseAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[calc(100vh-16rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Inspo ambient atmospheric lighting */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-brand-600/15 via-carmel-600/15 to-gold-500/15 blur-3xl pointer-events-none rounded-full" />
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-xl w-full space-y-6 relative z-10">
          
          {/* Header */}
          <div className="text-center">
            <Link to="/" className="inline-flex items-center gap-2.5 mb-4 group" aria-label="Skill Swap Home">
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-brand-700 via-brand-600 to-carmel-600 text-white flex items-center justify-center shadow-lg shadow-brand-900/40 ring-1 ring-gold-500/30 group-hover:scale-105 group-hover:shadow-brand-900/50 transition-all duration-300">
                <Repeat size={24} className="group-hover:rotate-180 transition-transform duration-500 text-gold-300" />
              </div>
            </Link>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50/80 dark:bg-brand-950/80 border border-brand-200/80 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-semibold mb-3 backdrop-blur-xs">
              <GraduationCap size={14} className="text-brand-600 dark:text-brand-400" />
              <span>{COLLEGE_NAME} Student Registration</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Create Your Student Account
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Join the Mount Carmel College peer skill exchange community
            </p>
          </div>

          <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl border border-slate-200/80 dark:border-white/10 rounded-3xl shadow-2xl p-7 sm:p-9 relative">
            {/* Firebase Error Alert */}
            {firebaseError && (
              <div
                role="alert"
                className="mb-6 p-4 rounded-2xl bg-rose-50/90 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2.5 shadow-2xs"
              >
                <AlertCircle size={18} className="shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-bold block mb-0.5">Registration Failed</span>
                  <span>{firebaseError}</span>
                </div>
              </div>
            )}

            {registeredSuccess ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto shadow-xs">
                  <CheckCircle2 size={32} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  Welcome to Skill Swap, {formData.fullName}!
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                  Your Mount Carmel College account has been successfully created. Redirecting to your personal dashboard...
                </p>
                <div className="pt-2">
                  <Button
                    size="lg"
                    variant="primary"
                    className="w-full justify-center shadow-md shadow-brand-500/20"
                    onClick={() => navigate('/dashboard')}
                  >
                    Enter Student Dashboard
                    <ArrowRight size={17} />
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* Full Name & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    id="reg-fullName"
                    name="fullName"
                    required
                    icon={User}
                    placeholder="e.g. Ananya Sharma"
                    value={formData.fullName}
                    onChange={handleChange}
                    error={errors.fullName}
                  />

                  <Input
                    label="College Email"
                    id="reg-email"
                    name="email"
                    type="email"
                    required
                    icon={Mail}
                    placeholder={`student${ALLOWED_EMAIL_DOMAIN}`}
                    value={formData.email}
                    onChange={handleChange}
                    error={errors.email}
                    helperText={`Must end with ${ALLOWED_EMAIL_DOMAIN}`}
                  />
                </div>

                {/* Course & Year/Semester */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-course" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                      Course <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        id="reg-course"
                        name="course"
                        value={formData.course}
                        onChange={handleChange}
                        className="block w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 py-2.5 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 transition-all"
                      >
                        {MCC_COURSES.map((course) => (
                          <option key={course} value={course}>
                            {course}
                          </option>
                        ))}
                      </select>
                    </div>
                    {errors.course && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">{errors.course}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="reg-yearSemester" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                      Year / Semester <span className="text-rose-500">*</span>
                    </label>
                    <select
                      id="reg-yearSemester"
                      name="yearSemester"
                      value={formData.yearSemester}
                      onChange={handleChange}
                      className="block w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 py-2.5 px-3.5 text-sm text-slate-900 dark:text-slate-100 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 transition-all"
                    >
                      <option value="1st Year (Sem 1-2)">1st Year (Sem 1-2)</option>
                      <option value="2nd Year (Sem 3-4)">2nd Year (Sem 3-4)</option>
                      <option value="3rd Year (Sem 5-6)">3rd Year (Sem 5-6)</option>
                      <option value="Postgraduate (PG Sem 1-4)">Postgraduate (PG Sem 1-4)</option>
                    </select>
                    {errors.yearSemester && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">{errors.yearSemester}</p>
                    )}
                  </div>
                </div>

                {/* Password & Confirm Password */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Password"
                    id="reg-password"
                    name="password"
                    type="password"
                    required
                    icon={Lock}
                    showPasswordToggle={true}
                    placeholder="Min 6 characters"
                    value={formData.password}
                    onChange={handleChange}
                    error={errors.password}
                    autoComplete="new-password"
                  />

                  <Input
                    label="Confirm Password"
                    id="reg-confirmPassword"
                    name="confirmPassword"
                    type="password"
                    required
                    icon={Lock}
                    showPasswordToggle={true}
                    placeholder="Re-enter password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    error={errors.confirmPassword}
                    autoComplete="new-password"
                  />
                </div>

                {/* Password Strength Gauge */}
                {formData.password && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">Password strength:</span>
                      <span className={`font-bold ${strength.text}`}>
                        {strength.label}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${strength.color}`}
                        style={{ width: `${strength.score}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Terms and Conditions Checkbox */}
                <div className="pt-2">
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-600 dark:text-slate-400">
                    <input
                      type="checkbox"
                      name="agreeTerms"
                      checked={formData.agreeTerms}
                      onChange={handleChange}
                      className="mt-0.5 rounded border-slate-300 dark:border-slate-700 dark:bg-slate-800 text-brand-600 focus:ring-brand-500"
                    />
                    <span>
                      I agree to the <strong className="text-slate-800 dark:text-slate-200">Mount Carmel College Peer Collaboration Guidelines</strong> and affirm that I am an actively enrolled student.
                    </span>
                  </label>
                  {errors.agreeTerms && (
                    <p className="mt-1.5 text-xs text-rose-600 font-medium">
                      {errors.agreeTerms}
                    </p>
                  )}
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  size="lg"
                  loading={isLoading}
                  disabled={isLoading}
                  className="w-full justify-center shadow-lg shadow-brand-500/20 mt-3"
                >
                  Create Student Account
                  <ArrowRight size={17} />
                </Button>

                {/* Link to Login */}
                <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                  Already registered?{' '}
                  <Link to="/login" className="font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300">
                    Sign in to your account
                  </Link>
                </div>
              </form>
            )}
          </div>

        </div>
      </div>
    </PublicLayout>
  );
};

export default RegisterPage;
