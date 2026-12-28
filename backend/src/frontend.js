import express from 'express'
import { existsSync, readdirSync } from 'node:fs'
import { extname, join, sep } from 'node:path'
import { config } from './config.js'

const YEAR = 'public, max-age=31536000, immutable'

export const isBuilt = () => existsSync(join(config.frontendDir, 'app.html'))

/** In production, Express also sends the built website. While developing, Vite does that. */
export function serveFrontend(app) {
  if (config.isDev || !isBuilt()) return
  const isHashed = (file) => file.includes(`${sep}assets${sep}`)
  // The build has already compressed scripts and styles. Send that copy to every browser that understands it.
  const small = new Set(readdirSync(join(config.frontendDir, 'assets')).filter((file) => file.endsWith('.br')))
  app.use('/assets', (request, response, next) => {
    const file = `${request.path.slice(1)}.br`
    if (small.has(file)) {
      response.vary('Accept-Encoding')
      if (request.acceptsEncodings('br')) {
        response.type(extname(request.path)).setHeader('Content-Encoding', 'br')
        request.url = `/${file}`
      }
    }
    next()
  })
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
