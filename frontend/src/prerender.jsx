import { prerenderToNodeStream } from 'react-dom/static'
import { StaticRouter } from 'react-router'
import { App } from './App.jsx'

/** The public pages that are written to HTML files during the build. */
export const pages = { '/': 'index.html', '/how-it-works': 'how-it-works.html', '/pricing': 'pricing.html', '/contact': 'contact.html' }

/** Draws one page to text, so visitors see it before any JavaScript has loaded. */
export async function renderPage(url) {
  const { prelude } = await prerenderToNodeStream(<StaticRouter location={url}><App /></StaticRouter>, { progressiveChunkSize: Infinity })
  let html = ''
  for await (const chunk of prelude) html += chunk
  // React writes the title and the meta tags first. They belong in the head.
  const [head] = html.match(/^(?:<title>.*?<\/title>|<meta[^>]*>|<link[^>]*>)*/)
  return { head, body: html.slice(head.length) }
}
