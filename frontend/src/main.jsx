import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { App } from './App.jsx'
import { downloadFirstPage } from './lazy-pages.js'
import { Crash } from './pages/Crash.jsx'
import './styles/index.css'

// One browser route holds the whole app. The real pages are listed in App.jsx.
const router = createBrowserRouter([{ path: '*', element: <App />, errorElement: <Crash /> }])
const app = <StrictMode><RouterProvider router={router} /></StrictMode>
const root = document.getElementById('root')

// The page is drawn once, when it is complete. If a download fails, <Crash /> explains it.
await downloadFirstPage(window.location.pathname).catch(() => {})

// The four public pages arrive with their content already in the HTML (see prerender.jsx).
if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
