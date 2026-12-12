import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { confirmPasswordReset, verifyPasswordResetCode } from 'firebase/auth'
import { ArrowRight, CircleCheck, LoaderCircle } from 'lucide-react'
import { auth } from '../../firebase/config'
import { friendlyAuthError } from '../../utils/authErrors'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import AuthLayout from '../../components/layout/AuthLayout'
import PasswordInput from '../../components/ui/PasswordInput'
import FormAlert from '../../components/ui/FormAlert'
import Field from '../../components/ui/Field'
import { Skeleton } from '../../components/ui/Skeletons'

function NewPassword() {
  useDocumentTitle('Set a new password')
  const [searchParams] = useSearchParams()
  const oobCode = searchParams.get('oobCode')

  // 'checking' -> verifying the emailed link, 'ready' -> show the form, 'invalid' -> bad/expired link, 'done' -> saved
  const [status, setStatus] = useState(oobCode ? 'checking' : 'invalid')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!oobCode) return undefined
    let cancelled = false
    verifyPasswordResetCode(auth, oobCode)
      .then((mail) => {
        if (cancelled) return
        setEmail(mail)
        setStatus('ready')
      })
      .catch(() => !cancelled && setStatus('invalid'))
    return () => {
      cancelled = true
    }
  }, [oobCode])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (password !== confirm) return setError('The two passwords do not match.')
    setBusy(true)
    try {
      await confirmPasswordReset(auth, oobCode, password)
      setStatus('done')
    } catch (err) {
      setError(friendlyAuthError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle={status === 'ready' ? `Choose a new password for ${email}.` : undefined}
    >
      {status === 'checking' && (
        <div className="space-y-4" role="status" aria-label="Verifying your link">
          <Skeleton className="h-11" />
          <Skeleton className="h-11" />
          <Skeleton className="h-12" />
        </div>
      )}

      {status === 'invalid' && (
        <div className="space-y-5">
          <FormAlert>This reset link is invalid or has expired.</FormAlert>
          <Link to="/reset-password" className="btn btn-primary btn-lg w-full">
            Request a new link
          </Link>
        </div>
      )}

      {status === 'done' && (
        <div className="flex flex-col items-center rounded-2xl bg-brand-50 px-5 py-8 text-center">
          <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-white text-brand-600 shadow-card">
            <CircleCheck size={28} />
          </span>
          <h2 className="text-lg font-bold">Password updated</h2>
          <p className="mt-1.5 text-sm text-ink-600">You can now log in with your new password.</p>
          <Link to="/login" className="btn btn-primary mt-5">
            Go to log in <ArrowRight size={18} />
          </Link>
        </div>
      )}

      {status === 'ready' && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <Field label="New password" htmlFor="password">
            <PasswordInput id="password" autoComplete="new-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm">
            <PasswordInput id="confirm" autoComplete="new-password" required minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat your password" />
          </Field>
          <FormAlert>{error}</FormAlert>
          <button type="submit" disabled={busy} className="btn btn-primary btn-lg w-full">
            {busy && <LoaderCircle size={18} className="animate-spin" />}
            {busy ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}

export default NewPassword
