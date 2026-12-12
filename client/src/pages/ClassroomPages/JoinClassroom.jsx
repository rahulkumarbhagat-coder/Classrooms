import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Info, KeyRound, LoaderCircle } from 'lucide-react'
import { useClassroom } from '../../utils/classroomUtils'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import PageHeader from '../../components/ui/PageHeader'
import FormAlert from '../../components/ui/FormAlert'
import { useToast } from '../../components/ui/toastContext'

function JoinClassroom() {
  useDocumentTitle('Join a class')
  const { joinClassroom } = useClassroom()
  const navigate = useNavigate()
  const toast = useToast()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const joined = await joinClassroom(code)
      toast.success(`You joined ${joined.name}!`)
      navigate(`/classroom/${joined._id}`)
    } catch (err) {
      setError(err.message || 'Could not join the class.')
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader back title="Join a class" subtitle="Enter the class code your teacher gave you." />

      <div className="mx-auto max-w-xl">
        <form onSubmit={handleSubmit} className="card card-pad space-y-6 md:p-8">
          <div className="flex flex-col items-center text-center">
            <span className="mb-4 grid size-16 place-items-center rounded-3xl bg-linear-to-br from-brand-400 to-brand-700 text-white shadow-glow">
              <KeyRound size={30} />
            </span>
            <h2 className="text-h2">Class invitation</h2>
            <p className="mt-1.5 max-w-sm text-sm text-ink-500">
              Ask your teacher for the 6-character code and type it in below.
            </p>
          </div>

          <div>
            <label htmlFor="inviteCode" className="label text-center">Class invite code</label>
            <input
              id="inviteCode"
              name="inviteCode"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6))}
              maxLength={6}
              required
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="AB12CD"
              aria-invalid={Boolean(error)}
              className="input !min-h-16 text-center font-mono !text-3xl font-bold uppercase tracking-[0.35em] placeholder:tracking-[0.35em] md:!text-4xl"
            />
            <p className="hint text-center">Codes aren’t case sensitive.</p>
          </div>

          <FormAlert>{error}</FormAlert>

          <button type="submit" disabled={busy || code.length < 6} className="btn btn-primary btn-lg w-full">
            {busy && <LoaderCircle size={18} className="animate-spin" />}
            {busy ? 'Joining…' : 'Join class'}
          </button>

          <p className="flex items-center justify-center gap-2 border-t border-ink-100 pt-5 text-sm text-ink-500">
            <Info size={16} className="shrink-0" /> Can’t find your code? Ask your teacher for help.
          </p>
        </form>
      </div>
    </>
  )
}

export default JoinClassroom
