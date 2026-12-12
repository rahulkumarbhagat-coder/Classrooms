import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight, ClipboardList, Users } from 'lucide-react'
import { getClassTheme } from '../../utils/classTheme'
import { fadeUp } from '../ui/motion'

/** A whole-card link to a classroom. Each class gets its own colour. */
export default function ClassCard({ classroom }) {
  const theme = getClassTheme(classroom._id)
  const students = classroom.students?.length ?? 0
  const quizzes = classroom.quizzes?.length ?? 0

  return (
    <motion.div variants={fadeUp} className="h-full">
      <Link
        to={`/classroom/${classroom._id}`}
        className="card card-interactive group flex h-full flex-col overflow-hidden"
      >
        <div className={`relative h-20 bg-linear-to-br ${theme.banner} md:h-24`}>
          <span className="absolute -right-5 -top-8 size-28 rounded-full bg-white/15" aria-hidden="true" />
          <span className="absolute bottom-0 left-6 size-14 translate-y-1/2 rounded-full bg-white/10" aria-hidden="true" />
          <span className="absolute right-4 top-4 grid size-9 place-items-center rounded-xl bg-white/20 text-white backdrop-blur transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
            <ArrowUpRight size={18} />
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4 md:p-5">
          <h3 className="line-clamp-1 text-base font-bold md:text-lg">{classroom.name}</h3>
          <p className="mt-0.5 line-clamp-1 text-sm text-ink-500">
            {[classroom.subject, classroom.gradeLevel].filter(Boolean).join(' · ')}
          </p>
          <div className="mt-4 flex flex-wrap gap-2 pt-1">
            <span className={`chip ${theme.soft}`}>
              <Users size={13} /> {students} {students === 1 ? 'student' : 'students'}
            </span>
            <span className="chip">
              <ClipboardList size={13} /> {quizzes} {quizzes === 1 ? 'quiz' : 'quizzes'}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
