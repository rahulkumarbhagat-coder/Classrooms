import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, LoaderCircle, Share2, UserPlus, Sparkles } from 'lucide-react'
import { useClassroom } from '../../utils/classroomUtils'
import useDocumentTitle from '../../hooks/useDocumentTitle'
import PageHeader from '../../components/ui/PageHeader'
import Field from '../../components/ui/Field'
import { useToast } from '../../components/ui/toastContext'

const GRADES = ['Elementary', 'Middle School', 'High School', 'College']
const STEPS = [
  { icon: Check, title: 'Create the class', text: 'Name it and pick a subject and grade level.' },
  { icon: Share2, title: 'Share the invite code', text: 'You’ll get a 6-character code to hand out.' },
  { icon: UserPlus, title: 'Students join', text: 'They enter the code and appear in your class.' },
  { icon: Sparkles, title: 'Assign AI quizzes', text: 'Generate a quiz and publish it to the class.' },
]

function CreateClassroom() {
  useDocumentTitle('New class')
  const { createClassroom } = useClassroom()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({ name: '', subject: '', gradeLevel: '', description: '' })
  const [busy, setBusy] = useState(false)

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const created = await createClassroom({
        name: form.name.trim(),
        subject: form.subject.trim(),
        gradeLevel: form.gradeLevel,
        description: form.description.trim(),
      })
      toast.success(`“${created.name}” is ready. Share the invite code with your students.`)
      navigate(`/classroom/${created._id}`)
    } catch (err) {
      toast.error(err.message || 'Could not create the class.')
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader back title="New class" subtitle="Create a class to organise your students and quizzes." />

      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        <form onSubmit={handleSubmit} className="card card-pad space-y-5 lg:col-span-8 md:space-y-6">
          <h2 className="text-h2">Class information</h2>

          <Field label="Class name" htmlFor="name">
            <input id="name" name="name" required maxLength={80} value={form.name} onChange={update} placeholder="e.g. Physics, 2nd year" className="input" />
          </Field>

          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Subject" htmlFor="subject">
              <input id="subject" name="subject" required maxLength={60} value={form.subject} onChange={update} placeholder="e.g. Mathematics" className="input" />
            </Field>
            <Field label="Grade level" htmlFor="gradeLevel">
              <select id="gradeLevel" name="gradeLevel" required value={form.gradeLevel} onChange={update} className={`input ${form.gradeLevel ? '' : 'text-ink-400'}`}>
                <option value="">Select grade level</option>
                {GRADES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Description" htmlFor="description" optional hint="Students will see this on the class page.">
            <textarea id="description" name="description" rows={4} maxLength={400} value={form.description} onChange={update} placeholder="What will this class cover?" className="input" />
          </Field>

          <div className="flex flex-col-reverse gap-3 border-t border-ink-100 pt-5 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => navigate(-1)} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn btn-primary">
              {busy && <LoaderCircle size={18} className="animate-spin" />}
              {busy ? 'Creating…' : 'Create class'}
            </button>
          </div>
        </form>

        <aside className="lg:col-span-4">
          <div className="card card-pad lg:sticky lg:top-8">
            <h2 className="text-lg font-bold">How it works</h2>
            <ol className="mt-4 space-y-4">
              {STEPS.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="flex gap-3.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                    <Icon size={17} />
                  </span>
                  <div>
                    <p className="text-sm font-bold">{i + 1}. {title}</p>
                    <p className="mt-0.5 text-[13px] text-ink-500">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </>
  )
}

export default CreateClassroom
