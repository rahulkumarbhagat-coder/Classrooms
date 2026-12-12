import { useState } from 'react'
import { Link } from 'react-router-dom'
import { sendPasswordResetEmail } from 'firebase/auth'
import { ArrowLeft, LoaderCircle, MailCheck } from 'lucide-react'
import { auth } from '../../firebase/config'
import { friendlyAuthError } from '../../utils/authErrors'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import AuthLayout from '../../components/layout/AuthLayout'
import FormAlert from '../../components/ui/FormAlert'
import Field from '../../components/ui/Field'

function ResetPassword() {
  useDocumentTitle('Reset password')
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setSent(true)
    } catch (err) {
      setError(friendlyAuthError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter the email you signed up with and we’ll send you a reset link."
      footer={
        <Link to="/login" className="inline-flex items-center gap-1.5 font-bold text-brand-700 hover:underline">
          <ArrowLeft size={16} /> Back to log in
        </Link>
      }
    >
      {sent ? (
        <div className="flex flex-col items-center rounded-2xl bg-brand-50 px-5 py-8 text-center">
          <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-white text-brand-600 shadow-card">
            <MailCheck size={28} />
          </span>
          <h2 className="text-lg font-bold">Check your inbox</h2>
          <p className="mt-1.5 text-sm text-ink-600">
            If an account exists for <strong className="break-all">{email}</strong>, a reset link is on its way.
          </p>
          <button type="button" onClick={() => setSent(false)} className="btn btn-ghost btn-sm mt-4">
            Use a different email
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <Field label="Email address" htmlFor="email">
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@school.edu"
              className="input"
            />
          </Field>
          <FormAlert>{error}</FormAlert>
          <button type="submit" disabled={busy} className="btn btn-primary btn-lg w-full">
            {busy && <LoaderCircle size={18} className="animate-spin" />}
            {busy ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}

export default ResetPassword
