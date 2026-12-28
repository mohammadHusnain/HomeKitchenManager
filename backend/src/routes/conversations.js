// Messages, for customers, owners and the admin. The service decides who may see which conversation.
import { Router } from 'express'
import { beforeSchema, conversationSchema, messageSchema, readSchema } from '../../../shared/schemas.js'
import { check } from '../lib/check.js'
import * as conversations from '../services/conversations.js'

const idOf = (request) => Number(request.params.id)

export const conversationRoutes = Router()
  .get('/', (request, response) => response.json(conversations.list(request.user, check(beforeSchema, request.query).before)))
  .post('/', (request, response) => response.json({ conversation: conversations.start(request.user, check(conversationSchema, request.body)) }))
  .get('/:id/messages', (request, response) => response.json(conversations.messages(request.user, idOf(request), check(beforeSchema, request.query).before)))
  // The WebSocket does the same. This is the way while it is not connected.
  .post('/:id/messages', (request, response) => response.status(201).json({ message: conversations.send(request.user, idOf(request), check(messageSchema, request.body)) }))
  .post('/:id/read', (request, response) => {
    conversations.markRead(request.user, idOf(request), check(readSchema, request.body).message_id)
    response.json({ result: 'read' })
  })
