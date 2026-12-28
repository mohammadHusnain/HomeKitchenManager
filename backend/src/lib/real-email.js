// Finds out whether an email address can receive mail, before an account is made. The link in the email then proves that it belongs to this person.
import { Resolver } from 'node:dns/promises'
import { config } from '../config.js'
import { invalid } from './errors.js'

/** Mailboxes that anyone can open and that disappear after some minutes. */
const throwaway = new Set([
  '10minutemail.com', 'dispostable.com', 'emailondeck.com', 'fakeinbox.com', 'getnada.com', 'guerrillamail.com', 'maildrop.cc', 'mailinator.com', 'mailnesia.com', 'mintemail.com',
  'mohmal.com', 'sharklasers.com', 'temp-mail.org', 'tempmail.com', 'throwawaymail.com', 'trashmail.com', 'yopmail.com',
])
/** Typing mistakes. Some of these names exist, but their mail goes to strangers. */
const mistakes = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmaill.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com',
  'hotmial.com': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com',
}
const LONGEST_WAIT = 4000

const noSuchServer = (error) => ['ENOTFOUND', 'ENODATA'].includes(error.code)
const ownDns = new Resolver({ timeout: 1200, tries: 1 })
const publicDns = new Resolver({ timeout: 1200, tries: 1 })
publicDns.setServers(['1.1.1.1', '8.8.8.8'])

/** On some Windows computers Node.js finds the wrong DNS server, and every question fails. Then a public one is asked. */
export async function findMailServers(domain, own = ownDns, other = publicDns) {
  try {
    return await own.resolveMx(domain)
  } catch (error) {
    if (noSuchServer(error)) throw error
    return other.resolveMx(domain)
  }
}

/** The tests put their own answer here, because they must not need the internet. */
export const mailServers = { find: findMailServers }

const bad = (message) => invalid({ email: message })

/** Only the part behind the @ is looked up. When the internet is away the address passes, and the link still has to be opened. */
export async function mustBeRealEmail(email) {
  const [name, domain] = email.split('@')
  if (mistakes[domain]) throw bad(`Did you mean ${name}@${mistakes[domain]}?`)
  if (throwaway.has(domain)) throw bad('Please use your own email, not a temporary one.')
  // The rules of Gmail for a new address. A shorter or stranger one does not exist.
  if (domain === 'gmail.com' && !/^[a-z0-9]{6,30}$/.test(name.split('+')[0].replaceAll('.', ''))) throw bad('This Gmail address does not exist. Please check it.')
  if (!config.checksEmailDomain) return
  let timer
  const wait = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('too slow')), LONGEST_WAIT) })
  try {
    const servers = await Promise.race([mailServers.find(domain), wait])
    if (servers.some((server) => server.exchange && server.exchange !== '.')) return
  } catch (error) {
    if (!noSuchServer(error)) return
  } finally {
    clearTimeout(timer)
  }
  throw bad(`"${domain}" cannot receive email. Please check your address.`)
}
