import { useEffect, useState } from 'react'

/** false at first, true once `ms` milliseconds have passed. Used to say "this is taking a while" only when it really is. */
export default function useAfterDelay(ms) {
  const [passed, setPassed] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setPassed(true), ms)
    return () => clearTimeout(id)
  }, [ms])
  return passed
}
