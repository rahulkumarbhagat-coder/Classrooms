import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChartColumn, CircleCheck, ClipboardList, KeyRound, Plus, School } from 'lucide-react'
import { useAuth } from '../utils/authUtils'
import { useClassroom } from '../utils/classroomUtils'
import quizStore from '../store/quizStore'
import { greeting } from '../utils/format'
import { averagePercent, getAvailability, getMyResults, resultPercent } from '../utils/quiz'
import DashboardHero from './dashboard/DashboardHero'
import SectionHeader from './dashboard/SectionHeader'
import ClassCard from './cards/ClassCard'
import StudentQuizCard from './cards/StudentQuizCard'
import StatCard from './ui/StatCard'
import EmptyState from './ui/EmptyState'
import { Skeleton } from './ui/Skeletons'
import { stagger } from './ui/motion'

// Open quizzes first, then upcoming, then the rest.
const ORDER = { open: 0, upcoming: 1, completed: 2, closed: 3 }

/** Everything a student needs on one screen: their classes and the quizzes they can take. */
const StudentDashboard = () => {
  const { userData } = useAuth()
  const { classroomData } = useClassroom()
  const navigate = useNavigate()
  const { classrooms, loaded } = classroomData
  const myId = userData.mongoId

  const items = useMemo(
    () =>
      classrooms
        .flatMap((classroom) =>
          (classroom.quizzes ?? [])
            .filter((quiz) => quiz.status === 'active')
            .map((quiz) => {
              const mine = getMyResults(quiz, myId)
              const best = mine.length ? mine.reduce((a, b) => (resultPercent(b) > resultPercent(a) ? b : a)) : null
              return { quiz, classroom, mine, best, availability: getAvailability(quiz, myId) }
            }),
        )
        .sort((a, b) => ORDER[a.availability.state] - ORDER[b.availability.state]),
    [classrooms, myId],
  )

  const openCount = items.filter((i) => i.availability.canStart).length
  const completed = items.filter((i) => i.mine.length > 0).length
  const myResults = items.flatMap((i) => i.mine)
  const average = averagePercent(myResults)

  const start = (quiz) => {
    quizStore.getState().newQuiz(quiz)
    quizStore.getState().newResults(null)
    navigate('/display-quiz')
  }

  const review = (quiz, entry) => {
    quizStore.getState().newQuiz(quiz)
    quizStore.getState().newResults(entry.result)
    navigate('/display-result')
  }

  return (
    <div className="space-y-8 md:space-y-10">
      <DashboardHero
        eyebrow={new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
        title={`${greeting()}, ${userData.firstName || 'there'}`}
        subtitle={
          openCount > 0
            ? `You have ${openCount} ${openCount === 1 ? 'quiz' : 'quizzes'} ready to take. Good luck!`
            : 'You’re all caught up. New quizzes from your teachers will appear here.'
        }
      >
        <Link to="/join-classroom" className="btn btn-lg bg-white !text-brand-800 shadow-lift hover:!bg-brand-50">
          <KeyRound size={18} /> Join a class
        </Link>
        <Link to="/display-my-quiz" className="btn btn-lg border-white/25 bg-white/10 text-white backdrop-blur hover:!bg-white/20">
          <ChartColumn size={18} /> My quiz history
        </Link>
      </DashboardHero>

      <motion.section variants={stagger} initial="hidden" animate="show" aria-label="Overview" className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <StatCard icon={School} label="My classes" value={loaded ? classrooms.length : '–'} tone="brand" />
        <StatCard icon={ClipboardList} label="Ready to take" value={loaded ? openCount : '–'} tone="amber" />
        <StatCard icon={CircleCheck} label="Completed" value={loaded ? completed : '–'} tone="sky" />
        <StatCard icon={ChartColumn} label="Average score" value={myResults.length ? `${average}%` : '–'} hint={myResults.length ? undefined : 'No attempts yet'} tone="violet" />
      </motion.section>

      <section aria-labelledby="quizzes-heading">
        <SectionHeader title={<span id="quizzes-heading">Your quizzes</span>} count={loaded ? items.length : undefined} />
        {!loaded ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-52" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState icon={ClipboardList} title="No quizzes available" description={classrooms.length ? 'When a teacher publishes a quiz in one of your classes, it will show up here.' : 'Join a class with the invite code from your teacher to see its quizzes.'}>
            {!classrooms.length && (
              <Link to="/join-classroom" className="btn btn-primary">
                <KeyRound size={18} /> Join a class
              </Link>
            )}
          </EmptyState>
        ) : (
          <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {items.map(({ quiz, classroom, best, mine, availability }) => (
              <StudentQuizCard
                key={quiz._id}
                quiz={quiz}
                classroom={classroom}
                availability={availability}
                bestResult={best}
                onStart={() => start(quiz)}
                onReview={() => review(quiz, mine[0])}
              />
            ))}
          </motion.div>
        )}
      </section>

      <section aria-labelledby="classes-heading">
        <SectionHeader
          title={<span id="classes-heading">My classes</span>}
          count={loaded ? classrooms.length : undefined}
          action={
            classrooms.length > 0 && (
              <Link to="/join-classroom" className="btn btn-soft btn-sm">
                <Plus size={16} /> Join class
              </Link>
            )
          }
        />
        {!loaded ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-44" />
            ))}
          </div>
        ) : classrooms.length === 0 ? (
          <EmptyState icon={School} title="You haven’t joined a class yet" description="Ask your teacher for a 6-character invite code.">
            <Link to="/join-classroom" className="btn btn-primary">
              <KeyRound size={18} /> Enter invite code
            </Link>
          </EmptyState>
        ) : (
          <motion.div variants={stagger} initial="hidden" animate="show" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {classrooms.map((classroom) => (
              <ClassCard key={classroom._id} classroom={classroom} />
            ))}
          </motion.div>
        )}
      </section>
    </div>
  )
}

export default StudentDashboard
