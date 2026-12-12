import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/**
 * Client-side quiz state.
 * Only the quiz the user is currently working on (and its result) is persisted,
 * so a refresh on /review-quiz or /display-quiz keeps working. Lists are
 * re-fetched from the server on every visit, so they are not stored.
 */
const quizStore = create(
  persist(
    (set) => ({
      quizData: null,
      quizResults: null,
      allQuizzes: [],

      newQuiz: (quiz) => set({ quizData: quiz }),
      newResults: (result) => set({ quizResults: result }),
      setAllQuiz: (quizzes) => set({ allQuizzes: Array.isArray(quizzes) ? quizzes : [] }),

      /** Called on logout so the next person on this browser starts clean. */
      reset: () => set({ quizData: null, quizResults: null, allQuizzes: [] }),
    }),
    {
      name: 'quiz-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ quizData: state.quizData, quizResults: state.quizResults }),
    },
  ),
)

export default quizStore
