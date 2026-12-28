import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { Logo } from '../components/Logo.jsx'
import { SkipLink } from './SkipLink.jsx'

/** The frame for customers. The kitchen's own name is the heading, so there is no website menu here. */
export default function CustomerLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <main id="main" tabIndex={-1} className="flex-1 outline-none"><Suspense fallback={<div className="min-h-dvh" />}><Outlet /></Suspense></main>
      <footer className="flex flex-wrap items-center justify-center gap-x-3 px-4 py-8 text-muted">Made with <Logo /></footer>
    </div>
  )
}
