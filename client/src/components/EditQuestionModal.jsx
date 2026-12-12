import { useState } from 'react'
import { Check, LoaderCircle } from 'lucide-react'
import Modal from './ui/Modal'
import Field from './ui/Field'
import FormAlert from './ui/FormAlert'
import { cleanAnswer, isMcq, isTrueFalse, isWritten, normaliseTrueFalse } from '../utils/quiz'

/* The form lives in its own component so its state is created fresh every time the
   modal opens (Modal only mounts its children while open). */
function EditForm({ question, onSave, onClose }) {
  const [draft, setDraft] = useState(question)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const setOption = (index, value) =>
    setDraft((d) => {
      const options = [...d.options]
      const wasAnswer = cleanAnswer(options[index]) === cleanAnswer(d.answer)
      options[index] = value
      // Keep the answer pointing at the same option when its text is edited.
      return { ...d, options, answer: wasAnswer ? value : d.answer }
    })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!draft.question_text?.trim()) return setError('The question can’t be empty.')
    if (isMcq(draft) && draft.options?.some((o) => !o.trim())) return setError('Fill in every answer option.')
    setError('')
    setBusy(true)
    try {
      await onSave(draft)
    } finally {
      setBusy(false)
    }
  }

  const tf = normaliseTrueFalse(draft.answer)

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Field label="Question" htmlFor="q-text">
        <textarea id="q-text" data-autofocus rows={3} value={draft.question_text ?? ''} onChange={(e) => setDraft((d) => ({ ...d, question_text: e.target.value }))} className="input" />
      </Field>

      {isMcq(draft) && (
        <fieldset>
          <legend className="label">Answer options</legend>
          <p className="hint !mt-0 mb-2.5">Select the radio button next to the correct answer.</p>
          <div className="space-y-2.5">
            {draft.options?.map((option, i) => {
              const correct = cleanAnswer(option) === cleanAnswer(draft.answer)
              return (
                <div key={i} className="flex items-center gap-2.5">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={correct}
                    aria-label={`Mark option ${i + 1} as correct`}
                    onClick={() => setDraft((d) => ({ ...d, answer: option }))}
                    className={`grid size-11 shrink-0 place-items-center rounded-xl border-2 transition-colors ${correct ? 'border-brand-600 bg-brand-600 text-white' : 'border-ink-200 bg-white text-transparent hover:border-ink-300'}`}
                  >
                    <Check size={18} strokeWidth={3} />
                  </button>
                  <input aria-label={`Option ${i + 1}`} value={option} onChange={(e) => setOption(i, e.target.value)} className="input" />
                </div>
              )
            })}
          </div>
        </fieldset>
      )}

      {isTrueFalse(draft) && (
        <fieldset>
          <legend className="label">Correct answer</legend>
          <div className="grid grid-cols-2 gap-3" role="radiogroup">
            {['True', 'False'].map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={tf === v}
                onClick={() => setDraft((d) => ({ ...d, answer: v }))}
                className={`min-h-12 rounded-xl border-2 font-bold transition-colors ${tf === v ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-ink-200 hover:border-ink-300'}`}
              >
                {v}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {isWritten(draft) && (
        <Field label="Sample answer" htmlFor="q-sample" hint="Used as a reference when answers are graded.">
          <textarea id="q-sample" rows={4} value={draft.sample_answer ?? ''} onChange={(e) => setDraft((d) => ({ ...d, sample_answer: e.target.value }))} className="input" />
        </Field>
      )}

      <FormAlert>{error}</FormAlert>

      <div className="flex flex-col-reverse gap-2.5 border-t border-ink-100 pt-5 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className="btn btn-outline">Cancel</button>
        <button type="submit" disabled={busy} className="btn btn-primary">
          {busy && <LoaderCircle size={17} className="animate-spin" />}
          {busy ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  )
}

const EditQuestionModal = ({ isOpen, onClose, question, onSave }) => (
  <Modal open={isOpen && Boolean(question)} onClose={onClose} title="Edit question" size="md">
    {question && <EditForm key={question.question_number} question={question} onSave={onSave} onClose={onClose} />}
  </Modal>
)

export default EditQuestionModal
