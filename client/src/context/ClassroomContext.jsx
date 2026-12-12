import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../utils/authUtils'
import { ClassroomContext } from '../utils/classroomUtils'
import { SERVER_UNREACHABLE, isNetworkError } from '../utils/authErrors'
import quizStore from '../store/quizStore'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'

const INITIAL = {
  classrooms: [],
  currentClassroom: null,
  students: [],
  quizzes: [],
  loading: false,
  // false until the first fetch has finished, so pages can tell "still loading" from "really empty"
  loaded: false,
  error: null,
}

const idOf = (value) => (value && typeof value === 'object' ? value._id : value)
const isPopulated = (list) => Array.isArray(list) && list.length > 0 && typeof list[0] === 'object'

/**
 * The server answers with slightly different shapes depending on the endpoint:
 *  - GET /user-classrooms   -> students are ids, quizzes are full documents
 *  - PUT /update-classroom  -> students are ids, quizzes are bare ids
 *  - POST /remove-student   -> students AND quizzes are full documents
 * Everything in the UI expects the first shape, so normalise to it. If an
 * endpoint returns un-populated quizzes we keep the ones we already had.
 */
const normalise = (next, previous) => ({
  ...next,
  students: (next.students ?? []).map(idOf),
  quizzes: isPopulated(next.quizzes) || !(next.quizzes ?? []).length ? (next.quizzes ?? []) : (previous?.quizzes ?? []),
})

export const ClassroomProvider = ({ children }) => {
  const { userData } = useAuth()
  const [classroomData, setClassroomData] = useState(INITIAL)

  /** Authenticated JSON request. Throws an Error carrying the server's own message. */
  const request = useCallback(
    async (path, { method = 'GET', body } = {}) => {
      const token = await userData.user.getIdToken()
      let response
      try {
        response = await fetch(`${BASE_URL}${path}`, {
          method,
          headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), Authorization: `Bearer ${token}` },
          body: body ? JSON.stringify(body) : undefined,
        })
      } catch (error) {
        throw isNetworkError(error) ? new Error(SERVER_UNREACHABLE) : error
      }
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error || data?.message || 'Something went wrong. Please try again.')
      return data
    },
    [userData.user],
  )

  const replaceClassroom = (classroomId, updated) =>
    setClassroomData((prev) => {
      const old = prev.classrooms.find((c) => c._id === classroomId)
      const next = normalise(updated, old)
      return {
        ...prev,
        classrooms: prev.classrooms.map((c) => (c._id === classroomId ? next : c)),
        currentClassroom: prev.currentClassroom?._id === classroomId ? next : prev.currentClassroom,
      }
    })

  // Fetch all classrooms for the signed-in user.
  const fetchClassrooms = useCallback(async () => {
    if (!userData.user) return
    setClassroomData((prev) => ({ ...prev, loading: true, error: null }))
    try {
      const classrooms = await request('/class/user-classrooms')
      setClassroomData((prev) => ({
        ...prev,
        classrooms: classrooms.map((c) => normalise(c)),
        loading: false,
        loaded: true,
      }))
    } catch (error) {
      console.error('Error fetching classrooms:', error)
      setClassroomData((prev) => ({ ...prev, error: error.message, loading: false, loaded: true }))
    }
  }, [userData.user, request])

  const createClassroom = async (classDetails) => {
    const created = await request('/class/new-classroom', {
      method: 'POST',
      body: { classDetails }, // the server generates the invite code
    })
    const classroom = normalise(created)
    setClassroomData((prev) => ({
      ...prev,
      classrooms: [...prev.classrooms, classroom],
      currentClassroom: classroom,
    }))
    return classroom
  }

  const joinClassroom = async (rawCode) => {
    const inviteCode = rawCode.trim().toUpperCase()
    if (classroomData.classrooms.some((c) => c.inviteCode === inviteCode)) {
      throw new Error('You are already a member of this class.')
    }
    const joined = await request('/class/join-classroom', { method: 'POST', body: { inviteCode } })
    // The join response isn't populated, so reload the list to get the class' quizzes too.
    await fetchClassrooms()
    return joined
  }

  const updateClassroom = async (classroomId, classDetails) => {
    const updated = await request(`/class/update-classroom/${classroomId}`, {
      method: 'PUT',
      body: { classDetails },
    })
    replaceClassroom(classroomId, updated)
    return updated
  }

  /**
   * Call after saving a quiz (create, edit, publish, submit a result) so every
   * list shows it straight away instead of waiting for the next refetch.
   * Patches the class the quiz belongs to and the cached all-quizzes list.
   */
  const upsertQuiz = useCallback((quiz) => {
    if (!quiz?._id) return
    const merge = (list = []) =>
      list.some((q) => q._id === quiz._id) ? list.map((q) => (q._id === quiz._id ? { ...q, ...quiz } : q)) : [...list, quiz]
    const classId = idOf(quiz.classroom)
    const patch = (c) => (c && c._id === classId ? { ...c, quizzes: merge(c.quizzes) } : c)
    setClassroomData((prev) => ({
      ...prev,
      classrooms: prev.classrooms.map(patch),
      currentClassroom: patch(prev.currentClassroom),
    }))
    const { allQuizzes, setAllQuiz } = quizStore.getState()
    setAllQuiz(merge(allQuizzes))
  }, [])

  const deleteClassroom = async (classroomId) => {
    await request(`/class/delete-classroom/${classroomId}`, { method: 'DELETE' })
    setClassroomData((prev) => ({
      ...prev,
      classrooms: prev.classrooms.filter((c) => c._id !== classroomId),
      currentClassroom: prev.currentClassroom?._id === classroomId ? null : prev.currentClassroom,
    }))
    return true
  }

  const removeStudentFromClassroom = async (classroomId, studentId) => {
    const updated = await request('/class/remove-student', {
      method: 'POST',
      body: { classroomId, studentId },
    })
    replaceClassroom(classroomId, updated)
    return updated
  }

  // Load classrooms once the user is known.
  useEffect(() => {
    if (userData.user && !userData.loading) fetchClassrooms()
  }, [fetchClassrooms, userData.user, userData.loading])

  // Forget everything on logout.
  useEffect(() => {
    if (!userData.user && !userData.loading) setClassroomData(INITIAL)
  }, [userData.user, userData.loading])

  const value = useMemo(
    () => ({
      classroomData,
      setClassroomData,
      fetchClassrooms,
      upsertQuiz,
      createClassroom,
      joinClassroom,
      updateClassroom,
      deleteClassroom,
      removeStudentFromClassroom,
    }),
    // The mutation helpers close over `request` / `classroomData`, so rebuild when those change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [classroomData, fetchClassrooms, request],
  )

  return <ClassroomContext.Provider value={value}>{children}</ClassroomContext.Provider>
}
