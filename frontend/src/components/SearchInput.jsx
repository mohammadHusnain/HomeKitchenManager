import { useEffect, useState } from 'react'
import { Input } from './Inputs.jsx'

/** Searches when the person stops typing for a moment, not after every letter. */
export function SearchInput({ value, onSearch, ...rest }) {
  const [text, setText] = useState(value)
  useEffect(() => {
    if (text.trim() === value) return undefined
    const timer = setTimeout(() => onSearch(text.trim()), 300)
    return () => clearTimeout(timer)
  })
  return <Input {...rest} type="search" maxLength={80} value={text} onChange={(event) => setText(event.target.value)} />
}
