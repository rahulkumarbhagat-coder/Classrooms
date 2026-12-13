import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { auth } from '../firebase/config'
import { AuthContext } from '../utils/authUtils'
import quizStore from '../store/quizStore'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'

const EMPTY_PROFILE = {
  firstName: '',
  lastName: '',
  email: '',
  isTeacher: false,
  classrooms: [],
  quizzes: [],
  mongoId: null,
}

/** Loads the user's profile (name, role, ...) from our own backend. */
const fetchUserFromBackend = async (user) => {
  if (!user) return null
  try {
    const response = await fetch(`${BASE_URL}/auth/user`, {
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user.getIdToken()}` },
    })
    if (!response.ok) return null
    return await response.json()
  } catch (error) {
    console.error('Error fetching user data:', error)
    return null
  }
}

/* The last profile we saw for this account, so a returning visitor sees their dashboard straight away
   instead of waiting on the backend. It's only for drawing the page: the backend still enforces every permission,
   and a fresh copy replaces it a moment later. */
const PROFILE_KEY = (uid) => `qc-profile:${uid}`
const readCachedProfile = (uid) => {
  try {
    return JSON.parse(localStorage.getItem(PROFILE_KEY(uid)) ?? 'null')
  } catch {
    return null
  }
}
const writeCachedProfile = (uid, profile) => {
  try {
    const { firstName, lastName, email, isTeacher, mongoId } = profile
    localStorage.setItem(PROFILE_KEY(uid), JSON.stringify({ firstName, lastName, email, isTeacher, mongoId }))
  } catch {
    /* storage full or blocked: just skip the cache */
  }
}
const clearCachedProfile = (uid) => {
  try {
    if (uid) localStorage.removeItem(PROFILE_KEY(uid))
  } catch {
    /* ignore */
  }
}

const profileFrom = (info) => ({
  firstName: info.firstName,
  lastName: info.lastName,
  email: info.email,
  isTeacher: info.isTeacher,
  classrooms: info.classrooms ?? [],
  quizzes: info.quizzes ?? [],
  mongoId: info._id ?? null,
})

export const AuthProvider = ({ children }) => {
  const [userData, setUserData] = useState({
    user: null,
    loading: true,
    ...EMPTY_PROFILE,
    showTypeModal: false,
  })

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        setUserData((prev) => ({ ...prev, user: null, loading: false }))
        return
      }
      // Show the page right away from the cached profile, then refresh it from the backend.
      const cached = readCachedProfile(currentUser.uid)
      if (cached) setUserData((prev) => ({ ...prev, ...cached, user: currentUser, loading: false }))

      const info = await fetchUserFromBackend(currentUser)
      if (info) writeCachedProfile(currentUser.uid, profileFrom(info))
      setUserData((prev) => ({
        ...prev,
        ...(info ? profileFrom(info) : {}),
        user: currentUser,
        loading: false,
      }))
    })
    return () => unsubscribe()
  }, [])

  const handleLogin = async (email, password) => {
    setUserData((prev) => ({ ...prev, loading: true }))
    try {
      const credential = await signInWithEmailAndPassword(auth, email, password)
      setUserData((prev) => ({ ...prev, user: credential.user }))
      window.location.href = '/'
    } catch (error) {
      console.error('Login error:', error)
      throw error
    } finally {
      setUserData((prev) => ({ ...prev, loading: false }))
    }
  }

  const signInWithGoogle = async () => {
    setUserData((prev) => ({ ...prev, loading: true }))
    try {
      const result = await signInWithPopup(auth, new GoogleAuthProvider())
      const user = result.user
      const info = await fetchUserFromBackend(user)

      if (info) {
        setUserData({ user, loading: false, ...profileFrom(info), showTypeModal: false })
        window.location.href = '/'
      } else {
        // First time with Google: ask whether they are a teacher or a student.
        setUserData((prev) => ({ ...prev, user, email: user.email, loading: false, showTypeModal: true }))
      }
    } catch (error) {
      console.error('Google login error:', error)
      setUserData((prev) => ({ ...prev, loading: false }))
      throw error
    }
  }

  const handleAccountSelection = async (isTeacher) => {
    setUserData((prev) => ({ ...prev, loading: true }))
    try {
      const user = userData.user
      const [firstName, ...rest] = (user.displayName || user.email.split('@')[0]).trim().split(/\s+/)
      const userInfo = {
        uid: user.uid,
        email: user.email,
        firstName,
        // The backend requires a last name; Google accounts don't always have one.
        lastName: rest.join(' ') || '-',
        isTeacher,
      }

      const response = await fetch(`${BASE_URL}/auth/new-user`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${await user.getIdToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(userInfo),
      })
      if (!response.ok) throw new Error('Could not create your account. Please try again.')

      const data = await response.json()
      setUserData((prev) => ({ ...prev, ...profileFrom(data), loading: false, showTypeModal: false }))
      window.location.href = '/'
    } catch (error) {
      console.error('Account selection error:', error)
      setUserData((prev) => ({ ...prev, loading: false }))
      throw error
    }
  }

  const handleLogout = useCallback(() => {
    clearCachedProfile(auth.currentUser?.uid)
    signOut(auth)
      .then(() => {
        quizStore.getState().reset()
        setUserData({ user: null, loading: false, ...EMPTY_PROFILE, showTypeModal: false })
        window.location.href = '/login'
      })
      .catch((error) => console.error('Logout error:', error))
  }, [])

  const value = useMemo(
    () => ({ userData, setUserData, handleLogin, handleLogout, signInWithGoogle, handleAccountSelection }),
    // The handlers only read `userData`, so they stay correct as long as we rebuild when it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userData, handleLogout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
