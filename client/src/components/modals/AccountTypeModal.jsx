import { useState } from 'react'
import { GraduationCap, LoaderCircle, School } from 'lucide-react'
import { signOut } from 'firebase/auth'
import { auth } from '../../firebase/config'
import { useAuth } from '../../utils/authUtils'
import Modal from '../ui/Modal'
import FormAlert from '../ui/FormAlert'
import { useConfirm } from '../ui/confirmContext'

/**
 * Shown after a first-time Google sign-in so we know whether this person
 * teaches or studies. Closing it signs them out again (with a confirmation).
 */
export default function AccountTypeModal() {
  const { userData, setUserData, handleAccountSelection } = useAuth()
  const confirm = useConfirm()
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')

  const choose = async (isTeacher) => {
    setError('')
    setBusy(isTeacher ? 'teacher' : 'student')
    try {
      await handleAccountSelection(isTeacher)
    } catch (err) {
      setError(err.message)
      setBusy(null)
    }
  }

  const cancel = async () => {
    const ok = await confirm({
      title: 'Cancel sign-in?',
      message: 'Closing this will sign you out. You can pick an account type next time you sign in.',
      confirmLabel: 'Sign me out',
      cancelLabel: 'Stay',
      tone: 'danger',
    })
    if (!ok) return
    await signOut(auth)
    setUserData((prev) => ({ ...prev, user: null, loading: false, showTypeModal: false }))
    window.location.href = '/login'
  }

  const options = [
    { key: 'teacher', isTeacher: true, icon: School, title: 'Teacher', text: 'Create classes and AI quizzes' },
    { key: 'student', isTeacher: false, icon: GraduationCap, title: 'Student', text: 'Join classes and take quizzes' },
  ]

  return (
    <Modal
      open={Boolean(userData.showTypeModal)}
      onClose={cancel}
      title="Welcome to QuizCraft!"
      description="How will you be using QuizCraft?"
      size="sm"
    >
      <div className="grid gap-3 xs:grid-cols-2">
        {options.map(({ key, isTeacher, icon: Icon, title, text }) => (
          <button
            key={key}
            type="button"
            disabled={busy !== null}
            onClick={() => choose(isTeacher)}
            className="card card-interactive flex flex-col items-center gap-2 p-5 text-center hover:!border-brand-400 disabled:opacity-60"
          >
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
              {busy === key ? <LoaderCircle size={24} className="animate-spin" /> : <Icon size={24} />}
            </span>
            <span className="font-bold">{title}</span>
            <span className="text-xs text-ink-500">{text}</span>
          </button>
        ))}
      </div>
      <FormAlert className="mt-4">{error}</FormAlert>
    </Modal>
  )
}
