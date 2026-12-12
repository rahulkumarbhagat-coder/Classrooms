import { useAuth } from '../utils/authUtils'
import useDocumentTitle from '../hooks/useDocumentTitle'
import Dashboard from '../components/Dashboard'
import StudentDashboard from '../components/StudentDashboard'

function Homepage() {
  const { userData } = useAuth()
  useDocumentTitle('Dashboard')
  return userData.isTeacher ? <Dashboard /> : <StudentDashboard />
}

export default Homepage
