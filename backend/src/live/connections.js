// Who is connected right now. One person can have several pages open.
const sockets = new Map()

export function addSocket(userId, socket) {
  if (!sockets.has(userId)) sockets.set(userId, new Set())
  sockets.get(userId).add(socket)
}

export function removeSocket(userId, socket) {
  sockets.get(userId)?.delete(socket)
  if (sockets.get(userId)?.size === 0) sockets.delete(userId)
}

export const socketsOf = (userId) => [...(sockets.get(userId) ?? [])]

/** Tells every open page of these people. Someone who is not connected loads the news later, through the normal API. */
export function tell(userIds, type, data) {
  const text = JSON.stringify({ type, ...data })
  for (const userId of new Set([userIds].flat())) for (const socket of socketsOf(userId)) socket.send(text)
}

export const LOGGED_OUT = 4401
/** After logging out in one browser. The others stay connected. */
export const closeLoggedOut = (userId) => socketsOf(userId).filter((socket) => !socket.stillLoggedIn()).forEach((socket) => socket.close(LOGGED_OUT, 'logged out'))
/** After a new password. */
export const disconnect = (userId) => socketsOf(userId).forEach((socket) => socket.close(LOGGED_OUT, 'logged out'))
