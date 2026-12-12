import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import { useAuth } from '../../utils/authUtils'
import { friendlyAuthError } from '../../utils/authErrors'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import AuthLayout from '../../components/layout/AuthLayout'
import AccountTypeModal from '../../components/modals/AccountTypeModal'
import PasswordInput from '../../components/ui/PasswordInput'
import GoogleIcon from '../../components/ui/GoogleIcon'
import FormAlert from '../../components/ui/FormAlert'
import Field from '../../components/ui/Field'

function Login() {
  useDocumentTitle('Log in')
  const { handleLogin, signInWithGoogle } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null) // 'email' | 'google' | null

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy('email')
    try {
      await handleLogin(form.email.trim(), form.password)
    } catch (err) {
      setError(friendlyAuthError(err, 'Login failed. Please try again.'))
      setBusy(null)
    }
  }

  const handleGoogle = async () => {
    setError('')
    setBusy('google')
    try {
      await signInWithGoogle()
    } catch (err) {
      setError(friendlyAuthError(err, 'Google sign-in failed. Please try again.'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to manage your classes and quizzes."
      footer={
        <>
          New to QuizCraft?{' '}
          <Link to="/register" className="font-bold text-brand-700 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="Email" htmlFor="email">
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={update}
            placeholder="you@school.edu"
            className="input"
          />
        </Field>

        <Field label="Password" htmlFor="password">
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={update}
            placeholder="Your password"
          />
          <div className="mt-2 text-right">
            <Link to="/reset-password" className="text-sm font-semibold text-brand-700 hover:underline">
              Forgot password?
            </Link>
          </div>
        </Field>

        <FormAlert>{error}</FormAlert>

        <button type="submit" disabled={busy !== null} className="btn btn-primary btn-lg w-full">
          {busy === 'email' ? <LoaderCircle size={18} className="animate-spin" /> : null}
          {busy === 'email' ? 'Logging in…' : 'Log in'}
          {busy !== 'email' && <ArrowRight size={18} />}
        </button>

        <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-ink-400">
          <span className="h-px flex-1 bg-ink-100" />
          or
          <span className="h-px flex-1 bg-ink-100" />
        </div>

        {/* type="button": inside a <form> a bare <button> would submit the login form too. */}
        <button type="button" onClick={handleGoogle} disabled={busy !== null} className="btn btn-outline btn-lg w-full">
          {busy === 'google' ? <LoaderCircle size={18} className="animate-spin" /> : <GoogleIcon />}
          Continue with Google
        </button>
      </form>

      <AccountTypeModal />
    </AuthLayout>
  )
}

export default Login
