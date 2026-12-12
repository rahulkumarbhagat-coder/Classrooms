import { useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import quizStore from '../store/quizStore'
import { useClassroom } from '../utils/classroomUtils'
import { useAuth } from '../utils/authUtils'
import { useToast } from '../components/ui/toastContext'
import { useConfirm } from '../components/ui/confirmContext'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'

/**
 * The things a teacher can do with a quiz, shared by the dashboard and the
 * class page so both behave identically.
 */
export default function useQuizActions() {
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const { fetchClassrooms } = useClassroom()
  const { userData } = useAuth()

  const open = useCallback(
    (path) => (quiz) => {
      quizStore.getState().newQuiz(quiz)
      navigate(path)
    },
    [navigate],
  )

  const deleteQuiz = useCallback(
    async (quiz) => {
      const ok = await confirm({
        title: 'Delete this quiz?',
        message: `“${quiz.title || 'Untitled quiz'}” and all of its results will be permanently removed.`,
        confirmLabel: 'Delete quiz',
        tone: 'danger',
      })
      if (!ok) return false
      try {
        const token = await userData.user.getIdToken()
        const response = await fetch(`${BASE_URL}/quiz/delete-quiz`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ id: quiz._id }),
        })
        if (!response.ok) throw new Error('delete failed')
        const { allQuizzes, setAllQuiz } = quizStore.getState()
        setAllQuiz(allQuizzes.filter((q) => q._id !== quiz._id))
        fetchClassrooms() // class cards show a quiz count
        toast.success('Quiz deleted')
        return true
      } catch {
        toast.error('Could not delete the quiz. Please try again.')
        return false
      }
    },
    [confirm, fetchClassrooms, toast, userData.user],
  )

  return useMemo(
    () => ({
      review: open('/review-quiz'),
      settings: open('/quiz-setting'),
      preview: open('/display-quiz'),
      results: open('/display-all-result'),
      deleteQuiz,
    }),
    [open, deleteQuiz],
  )
}
