import express from 'express'
import { existsSync } from 'node:fs'
import { join, sep } from 'node:path'
import { config } from './config.js'

const YEAR = 'public, max-age=31536000, immutable'

/** In production, Express also sends the built website. While developing, Vite does that. */
export function serveFrontend(app) {
  if (config.isDev || !existsSync(join(config.frontendDir, 'app.html'))) return
  const isHashed = (file) => file.includes(`${sep}assets${sep}`)
  app.use(express.static(config.frontendDir, {
    // /pricing finds pricing.html, which already contains the page's text.
    extensions: ['html'],
    setHeaders: (response, file) => response.setHeader('Cache-Control', isHashed(file) ? YEAR : 'no-cache'),
  }))
  // Every other page is drawn by the browser. A missing file, such as /photo.jpg, stays a 404.
  app.get('/{*page}', (request, response, next) => {
    if (/\.\w+$/.test(request.path)) return next()
    response.setHeader('Cache-Control', 'no-cache')
    return response.sendFile(join(config.frontendDir, 'app.html'))
  })
}
