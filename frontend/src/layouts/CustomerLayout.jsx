import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { TextLink } from '../components/TextLink.jsx'
import { SkipLink } from './SkipLink.jsx'

/** The frame for customers. The kitchen's own name is the heading, so there is no website menu here. */
export default function CustomerLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <main id="main" tabIndex={-1} className="flex-1 outline-none"><Suspense fallback={<div className="min-h-dvh" />}><Outlet /></Suspense></main>
      <footer className="px-4 py-6 text-center text-sm text-muted">Made with <TextLink to="/">Home Kitchen Manager</TextLink></footer>
    </div>
  )
}
