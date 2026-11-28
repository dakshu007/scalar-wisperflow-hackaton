import { useState } from 'react'

export type LocalTask = { id: string; text: string; done: boolean }

function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('gharbolo:workspace:' + key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}

export function useStore<T>(key: string, fallback: T) {
  const [value, setValue] = useState(() => read(key, fallback))
  return [value, (next: T) => {
    localStorage.setItem('gharbolo:workspace:' + key, JSON.stringify(next))
    setValue(next)
  }] as const
}
