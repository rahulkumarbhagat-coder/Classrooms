import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { ArrowRight, Check, GraduationCap, LoaderCircle, School } from 'lucide-react'
import { auth } from '../../firebase/config'
import { useAuth } from '../../utils/authUtils'
import { friendlyAuthError } from '../../utils/authErrors'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import AuthLayout from '../../components/layout/AuthLayout'
import AccountTypeModal from '../../components/modals/AccountTypeModal'
import PasswordInput from '../../components/ui/PasswordInput'
import GoogleIcon from '../../components/ui/GoogleIcon'
import FormAlert from '../../components/ui/FormAlert'
import Field from '../../components/ui/Field'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'

const ROLES = [
  { value: true, icon: School, title: 'Teacher', text: 'Create classes & quizzes' },
  { value: false, icon: GraduationCap, title: 'Student', text: 'Join classes & take quizzes' },
]

/** 0-4 rough strength score, just to nudge people towards a decent password. */
const strengthOf = (pw) => {
  let score = 0
  if (pw.length >= 6) score += 1
  if (pw.length >= 10) score += 1
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1
  return score
}
const STRENGTH = [
  { label: 'Too short', bar: 'bg-ink-200', text: 'text-ink-400' },
  { label: 'Weak', bar: 'bg-rose-500', text: 'text-rose-600' },
  { label: 'Okay', bar: 'bg-amber-500', text: 'text-amber-600' },
  { label: 'Good', bar: 'bg-brand-400', text: 'text-brand-700' },
  { label: 'Strong', bar: 'bg-brand-600', text: 'text-brand-700' },
]

function Register() {
  useDocumentTitle('Create account')
  const { handleLogin, signInWithGoogle } = useAuth()
  const [isTeacher, setIsTeacher] = useState(null)
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  const strength = useMemo(() => strengthOf(form.password), [form.password])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Validate everything BEFORE creating the Firebase account, otherwise a
    // missing role would leave a half-registered user behind.
    if (isTeacher === null) return setError('Please choose whether you are a teacher or a student.')
    if (form.password.length < 6) return setError('Your password must be at least 6 characters.')
    if (form.password !== form.confirmPassword) return setError('The two passwords do not match.')

    setBusy('email')
    let firebaseUser = null
    try {
      const credential = await createUserWithEmailAndPassword(auth, form.email.trim(), form.password)
      firebaseUser = credential.user

      const response = await fetch(`${BASE_URL}/auth/new-user`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${await firebaseUser.getIdToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), isTeacher }),
      })
      if (!response.ok) throw new Error('We could not finish setting up your account. Please try again.')

      await handleLogin(form.email.trim(), form.password) // signs in and goes to the dashboard
    } catch (err) {
      // Roll back the half-created account so the person can simply try again.
      if (firebaseUser) await firebaseUser.delete().catch(() => {})
      setError(friendlyAuthError(err))
      setBusy(null)
    }
  }

  const handleGoogle = async () => {
    setError('')
    setBusy('google')
    try {
      await signInWithGoogle()
    } catch (err) {
      setError(friendlyAuthError(err, 'Google sign-up failed. Please try again.'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Set up in under a minute. No credit card needed."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-brand-700 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <fieldset>
          <legend className="label">I am a…</legend>
          <div role="radiogroup" className="grid grid-cols-2 gap-3">
            {ROLES.map(({ value, icon: Icon, title, text }) => {
              const selected = isTeacher === value
              return (
                <button
                  key={title}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setIsTeacher(value)}
                  className={`relative flex flex-col items-start gap-1 rounded-2xl border-2 p-3.5 text-left transition-all md:p-4 ${
                    selected
                      ? 'border-brand-500 bg-brand-50 shadow-glow'
                      : 'border-ink-100 bg-white hover:border-ink-300'
                  }`}
                >
                  <span
                    className={`grid size-9 place-items-center rounded-xl ${selected ? 'bg-brand-600 text-white' : 'bg-ink-100 text-ink-600'}`}
                  >
                    <Icon size={19} />
                  </span>
                  <span className="mt-1 text-sm font-bold text-ink-900">{title}</span>
                  <span className="text-xs leading-snug text-ink-500">{text}</span>
                  {selected && (
                    <span className="absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-full bg-brand-600 text-white">
                      <Check size={12} strokeWidth={3} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className="grid gap-5 xs:grid-cols-2 xs:gap-4">
          <Field label="First name" htmlFor="firstName">
            <input id="firstName" name="firstName" autoComplete="given-name" required value={form.firstName} onChange={update} placeholder="Jane" className="input" />
          </Field>
          <Field label="Last name" htmlFor="lastName">
            <input id="lastName" name="lastName" autoComplete="family-name" required value={form.lastName} onChange={update} placeholder="Doe" className="input" />
          </Field>
        </div>

        <Field label="Email" htmlFor="email">
          <input id="email" name="email" type="email" inputMode="email" autoComplete="email" required value={form.email} onChange={update} placeholder="you@school.edu" className="input" />
        </Field>

        <Field label="Password" htmlFor="password">
          <PasswordInput id="password" name="password" autoComplete="new-password" required value={form.password} onChange={update} placeholder="At least 6 characters" />
          {form.password && (
            <div className="mt-2.5 flex items-center gap-3" aria-live="polite">
              <div className="flex flex-1 gap-1.5">
                {[1, 2, 3, 4].map((n) => (
                  <span key={n} className={`h-1.5 flex-1 rounded-full transition-colors ${strength >= n ? STRENGTH[strength].bar : 'bg-ink-100'}`} />
                ))}
              </div>
              <span className={`text-xs font-bold ${STRENGTH[strength].text}`}>{STRENGTH[strength].label}</span>
            </div>
          )}
        </Field>

        <Field label="Confirm password" htmlFor="confirmPassword">
          <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" required value={form.confirmPassword} onChange={update} placeholder="Repeat your password" />
        </Field>

        <FormAlert>{error}</FormAlert>

        <button type="submit" disabled={busy !== null} className="btn btn-primary btn-lg w-full">
          {busy === 'email' && <LoaderCircle size={18} className="animate-spin" />}
          {busy === 'email' ? 'Creating account…' : 'Create account'}
          {busy !== 'email' && <ArrowRight size={18} />}
        </button>

        <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-ink-400">
          <span className="h-px flex-1 bg-ink-100" />
          or
          <span className="h-px flex-1 bg-ink-100" />
        </div>

        <button type="button" onClick={handleGoogle} disabled={busy !== null} className="btn btn-outline btn-lg w-full">
          {busy === 'google' ? <LoaderCircle size={18} className="animate-spin" /> : <GoogleIcon />}
          Sign up with Google
        </button>
      </form>

      <AccountTypeModal />
    </AuthLayout>
  )
}

export default Register
