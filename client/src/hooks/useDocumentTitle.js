import { useEffect } from 'react'

/** Sets the browser tab title, e.g. "Dashboard · QuizCraft". */
export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · QuizCraft` : 'QuizCraft | AI quizzes for modern classrooms'
  }, [title])
}
