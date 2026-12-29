// The pictures beside the account forms. They answer to what is typed, and the words of the form already say the same, so screen readers skip them.
import { MapPin } from 'lucide-react'
import { placeName } from '@shared/places.js'
import { Lid } from '../../components/Lid.jsx'
import { Plate } from '../../components/Photo.jsx'
import { Steam } from '../../components/Steam.jsx'

const firstWord = (text) => text.trim().split(/\s+/)[0]

/** Log in: a pot with a lid. `open` goes from 0 (closed) to 3 (the lid is gone). A wrong password makes the lid clatter. */
export function Pot({ plate, open = 1, isStuck = false }) {
  return (
    <div className="pot" data-open={isStuck ? 0 : open} data-stuck={isStuck || undefined}>
      <div className="side-lean">
        <div className="roll-in relative"><Plate name={plate} sizes="(min-width: 64rem) 30rem, 15rem" /></div>
        <Lid className="pot-lid" />
      </div>
      <Steam key={open} />
    </div>
  )
}

const bowls = [['name', 'Name', 'dal'], ['email', 'Email', 'palak'], ['password', 'Password', 'karahi'], ['password_again', 'Again', 'chana']]

/** Register as a customer: a thali. Every finished answer puts one bowl on the tray. */
export function Thali({ name, done }) {
  const count = bowls.filter(([field]) => done[field]).length
  return (
    <div className="thali" data-beat={count && count % 2 ? 'odd' : 'even'} data-count={count}>
      {bowls.map(([field, label, plate], index) => (
        <div key={field} className="thali-slot" data-place={index + 1} data-done={done[field] || undefined}>
          <span className="thali-label">{label}</span>
          <Plate name={plate} sizes="12rem" />
        </div>
      ))}
      <span className="thali-cup"><span>{count}/4</span></span>
      <p className="place-card" data-shown={name.trim() ? '' : undefined}><span dir="auto">{firstWord(name)}</span></p>
      {count === 4 && <Steam />}
    </div>
  )
}

/** Register a kitchen: a small shop. The sign shows the name while it is typed, and the shop opens when the form is complete. */
export function Stall({ kitchen, cook, place, done }) {
  const isOpen = Object.values(done).every(Boolean)
  return (
    <div className="stall">
      <div className="stall-room" data-lit={done.email || undefined}>
        {['biryani', 'karahi', 'dal'].map((plate) => <span key={plate} className="stall-dish" data-done={done.password || undefined}><Plate name={plate} sizes="9rem" /></span>)}
      </div>
      <div className="stall-counter">
        <p className="stall-place" data-shown={done.place || undefined}><MapPin className="stall-pin" /><span>{done.place ? placeName(place) : ''}</span></p>
        <p className="stall-tag" data-open={isOpen || undefined}><span>Closed</span><span>Open</span></p>
      </div>
      <div className="stall-awning">{Array.from({ length: 9 }, (_, index) => <span key={index} />)}</div>
      <div className="stall-sign" data-beat={kitchen.length % 2 ? 'odd' : 'even'}>
        <p dir="auto" className="stall-name">{kitchen.trim() || 'Your kitchen'}</p>
        <p dir="auto" className="stall-cook">{cook.trim() ? `${firstWord(cook)} is cooking` : 'Who is cooking?'}</p>
      </div>
    </div>
  )
}
