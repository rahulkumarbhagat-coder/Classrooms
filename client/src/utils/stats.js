import { averagePercent } from './quiz'

/**
 * The server does not return per-student stats, but every quiz carries its
 * `results[]` (one entry per attempt, `user` = the student's id), so we can
 * work them out on the client: how many distinct quizzes each student has
 * taken and their average score.
 */
export const computeStudentStats = (students, quizzes) => {
  const byStudent = new Map()
  quizzes.forEach((quiz) => {
    ;(quiz.results ?? []).forEach((entry) => {
      const id = String(entry.user?._id ?? entry.user ?? '')
      if (!id) return
      if (!byStudent.has(id)) byStudent.set(id, { quizIds: new Set(), entries: [] })
      const bucket = byStudent.get(id)
      bucket.quizIds.add(String(quiz._id))
      bucket.entries.push(entry)
    })
  })

  return students.map((student) => {
    const bucket = byStudent.get(String(student._id))
    return {
      ...student,
      quizzesTaken: bucket ? bucket.quizIds.size : 0,
      averageScore: bucket ? averagePercent(bucket.entries) : null,
    }
  })
}
