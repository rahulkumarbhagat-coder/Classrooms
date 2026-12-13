import { StrictMode, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/jetbrains-mono'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { ClassroomProvider } from './context/ClassroomContext.jsx'
import ToastProvider from './components/ui/ToastProvider.jsx'
import ConfirmProvider from './components/ui/ConfirmProvider.jsx'
import RequireAuth from './components/layout/RequireAuth.jsx'
import ErrorPage from './pages/ErrorPage.jsx'

// Every screen is its own chunk, so people only download what they open.
const Homepage = lazy(() => import('./pages/HomePage.jsx'))
const Login = lazy(() => import('./pages/AuthPages/Login.jsx'))
const Register = lazy(() => import('./pages/AuthPages/Register.jsx'))
const ResetPassword = lazy(() => import('./pages/AuthPages/ResetPassword.jsx'))
const NewPassword = lazy(() => import('./pages/AuthPages/NewPassword.jsx'))
const CreateClassroom = lazy(() => import('./pages/ClassroomPages/CreateClassroom.jsx'))
const JoinClassroom = lazy(() => import('./pages/ClassroomPages/JoinClassroom.jsx'))
const ClassroomDashboard = lazy(() => import('./pages/ClassroomPages/ClassroomDashboard.jsx'))
const QuizForm = lazy(() => import('./pages/QuizPages/QuizForm.jsx'))
const ReviewQuiz = lazy(() => import('./pages/QuizPages/ReviewQuiz.jsx'))
const QuizSetting = lazy(() => import('./pages/QuizPages/QuizSetting.jsx'))
const DisplayQuiz = lazy(() => import('./pages/QuizPages/DisplayQuiz.jsx'))
const StudentResults = lazy(() => import('./pages/QuizPages/StudentResults.jsx'))
const QuizHistory = lazy(() => import('./pages/QuizPages/QuizHistory.jsx'))
const AllResult = lazy(() => import('./pages/QuizPages/AllResult.jsx'))

// Don't wait for sign-in to finish before fetching the dashboard code: start it now, in parallel.
if (window.location.pathname === '/') import('./pages/HomePage.jsx')

const authed = (element, role) => <RequireAuth role={role}>{element}</RequireAuth>

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: authed(<Homepage />) },

      // public
      { path: '/login', element: <Login /> },
      { path: '/register', element: <Register /> },
      { path: '/reset-password', element: <ResetPassword /> },
      { path: '/new-password', element: <NewPassword /> },

      // teachers
      { path: '/generate-quiz', element: authed(<QuizForm />, 'teacher') },
      { path: '/review-quiz', element: authed(<ReviewQuiz />, 'teacher') },
      { path: '/quiz-setting', element: authed(<QuizSetting />, 'teacher') },
      { path: '/create-classroom', element: authed(<CreateClassroom />, 'teacher') },

      // students
      { path: '/join-classroom', element: authed(<JoinClassroom />, 'student') },
      { path: '/display-my-quiz', element: authed(<QuizHistory />, 'student') },

      // everyone signed in
      { path: '/classroom/:id', element: authed(<ClassroomDashboard />) },
      { path: '/display-quiz', element: authed(<DisplayQuiz />) },
      { path: '/display-result', element: authed(<StudentResults />) },
      { path: '/display-all-result', element: authed(<AllResult />) },

      // old URLs that used to be linked from the app
      { path: '/student/:id', element: <Navigate to="/" replace /> },
      { path: '/teacher/:id', element: <Navigate to="/" replace /> },

    ],
  },
  { path: '*', element: <ErrorPage notFound /> },
])

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* reducedMotion="user": animations switch off for people who ask their OS for less motion */}
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <ClassroomProvider>
          <ToastProvider>
            <ConfirmProvider>
              <RouterProvider router={router} />
            </ConfirmProvider>
          </ToastProvider>
        </ClassroomProvider>
      </AuthProvider>
    </MotionConfig>
  </StrictMode>,
)
