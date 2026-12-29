import { Check } from 'lucide-react'
import { plans } from '@shared/plans.js'
import { Button } from '../../components/Button.jsx'
import { Money } from '../../components/Money.jsx'
import { Headline, Reveal } from '../../components/Reveal.jsx'
import { TextLink } from '../../components/TextLink.jsx'

const free = [`${plans.free.dish_limit} active dishes`, `${plans.free.order_limit} orders a month`, 'Your own menu link', 'The weekly profit report']
const pro = ['No limit on dishes or orders', 'Reports as a spreadsheet']

/** A check that is drawn from left to right when its line arrives. */
const Tick = () => <Check aria-hidden="true" strokeWidth={3} className="tick size-6 shrink-0 text-coffee" />

export function Plans() {
  return (
    <section aria-labelledby="plans-title" className="bg-latte">
      <div className="mx-auto grid max-w-page gap-12 px-4 py-24 md:px-6 lg:grid-cols-12 lg:py-32">
        <div className="lg:col-span-7">
          <Headline id="plans-title" dot={false} className="text-6xl">Free is enough to start</Headline>
          <Reveal as="ul" stagger className="mt-12 grid gap-x-8 sm:grid-cols-2">
            {free.map((item) => <li key={item} className="flex items-center gap-3 border-t border-ink/30 py-4 text-xl font-medium"><Tick />{item}</li>)}
          </Reveal>
        </div>
        <Reveal className="self-end rounded-dialog bg-surface p-6 md:p-8 lg:col-span-5">
          <h3 className="flex items-baseline justify-between gap-4 text-2xl"><span>Pro</span><span><Money paisa={plans.pro.price_paisa} /> <span className="text-base text-muted">a month</span></span></h3>
          <ul className="mt-6">{pro.map((item) => <li key={item} className="flex items-center gap-3 border-t border-line py-3 text-lg"><Tick />{item}</li>)}</ul>
          <p className="border-t border-line pt-3 text-muted">Pro is a demonstration. Nobody pays, and the website never asks for a card. <TextLink to="/pricing">Read about the plans</TextLink></p>
          <Button size="large" to="/signup" className="mt-6 w-full">Start free</Button>
        </Reveal>
      </div>
    </section>
  )
}
