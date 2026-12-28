import { WeekGrid } from '../../components/WeekGrid.jsx'
import { Reveal } from '../../components/Reveal.jsx'

const jobs = [
  ['Plan', 'Put dishes on each day, or copy last week in one click.'],
  ['Share', 'Send your menu link on WhatsApp.'],
  ['Collect', 'Customers order until your closing time. Nothing is oversold.'],
  ['Accept', 'Say yes or no to each order.'],
  ['Cook', 'See how many portions of each dish to make.'],
  ['Deliver', 'Mark orders delivered and paid.'],
  ['Count', 'Read what each dish really earned.'],
]
// Any Monday works here, because the dates are not shown.
const days = jobs.map(([title, text], index) => ({ date: `2026-01-${String(5 + index).padStart(2, '0')}`, title, text }))

export function WeekStrip() {
  return (
    <section aria-labelledby="week-title" className="bg-aubergine">
      <div className="mx-auto max-w-page px-4 py-16 md:px-6 lg:py-24">
        <h2 id="week-title" className="mb-8 max-w-text text-3xl text-surface lg:text-4xl">One week, from menu to profit</h2>
        <Reveal className="reveal-days">
          <WeekGrid days={days} showDates={false} label="A week with Home Kitchen Manager">
            {(day) => (
              <>
                <p className="font-heading text-xl font-bold text-primary">{day.title}</p>
                <p className="mt-1">{day.text}</p>
              </>
            )}
          </WeekGrid>
        </Reveal>
      </div>
    </section>
  )
}
