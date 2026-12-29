import { useEffect, useRef, useState } from 'react'
import { Link2 } from 'lucide-react'
import { StatusBadge } from '../../components/Badge.jsx'
import { Money } from '../../components/Money.jsx'
import { Photo } from '../../components/Photo.jsx'
import { PriceBar } from '../../components/PriceBar.jsx'
import { Headline } from '../../components/Reveal.jsx'
import { StatNumber } from '../../components/StatNumber.jsx'
import { useIsReady } from '../../lib/useIsReady.js'

const plan = [['Monday', 'chicken-biryani', 'Chicken biryani', 20], ['Tuesday', 'dal-tadka', 'Daal tadka', 15], ['Wednesday', 'beef-nihari', 'Beef nihari', 12], ['Thursday', 'aloo-paratha', 'Aloo paratha', 30]]
const toCook = [['Chicken biryani', 14], ['Daal tadka', 9], ['Beef nihari', 6]]
const earned = [['Chicken biryani', 540000, 1], ['Beef nihari', 372000, 0.69], ['Aloo paratha', 186000, 0.34], ['Daal tadka', 151000, 0.28]]

const steps = [
  {
    title: 'Plan once, then copy',
    text: 'Put dishes on each day and say how many portions you can cook. Next week, copy it all in one click.',
    scene: (
      <ul>
        {plan.map(([day, photo, name, portions]) => (
          <li key={day} className="week-part flex items-center gap-4 border-b border-line py-3 first:pt-0 last:border-0 last:pb-0">
            <span className="size-16 shrink-0 overflow-hidden rounded-control"><Photo name={photo} sizes="64px" /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm text-muted">{day}</span><span className="block font-semibold">{name}</span></span>
            <span className="text-muted tabular-nums">{portions} portions</span>
          </li>
        ))}
      </ul>
    ),
  },
  {
    title: 'Send one link',
    text: 'Your menu has its own page. Customers choose a day, order and follow their food, without an account.',
    scene: (
      <div className="flex flex-col gap-4">
        <p className="week-part flex items-center gap-3 rounded-full bg-page px-4 py-3 font-semibold"><Link2 className="size-icon shrink-0 text-primary" /><span className="truncate">your-website/k/your-kitchen</span></p>
        <div className="week-part aspect-4/3 overflow-hidden rounded-card"><Photo name="chicken-karahi" sizes="(min-width: 64rem) 480px, 86vw" /></div>
        <p className="week-part flex items-center justify-between gap-4 text-xl font-medium"><span>Chicken karahi</span><Money paisa={48000} /></p>
      </div>
    ),
  },
  {
    title: 'Cook the right amount',
    text: 'Orders stop at your limit and at your closing time. You see how many portions of each dish to make.',
    scene: (
      <div className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-4"><StatNumber large label="Portions to cook today">29</StatNumber><StatusBadge status="cooking" /></div>
        <ul>{toCook.map(([name, count]) => <li key={name} className="week-part flex justify-between gap-4 border-t border-line py-3 text-lg"><span>{name}</span><span className="font-semibold tabular-nums">{count}</span></li>)}</ul>
      </div>
    ),
  },
  {
    title: 'Know what you earned',
    text: 'The weekly report shows the profit of every dish, with the cost from the day it was ordered.',
    scene: (
      <div className="flex flex-col gap-6">
        <StatNumber large tone="good" label="Profit this week"><Money paisa={1249000} /></StatNumber>
        <ul className="flex flex-col gap-3">
          {earned.map(([name, profit, share]) => (
            <li key={name} className="week-part">
              <span className="flex justify-between gap-4"><span>{name}</span><Money paisa={profit} className="font-semibold" /></span>
              <span className="week-bar mt-1 block h-2 origin-left rounded-full bg-leaf" style={{ transform: `scaleX(${share})` }} />
            </li>
          ))}
        </ul>
        <PriceBar price={3680000} cost={2431000} priceLabel="sales" />
      </div>
    ),
  },
]

/** Four short steps and one picture, on about one screen. The picture follows the step in the middle of the screen, until one is pressed. */
export function WeekStory() {
  const [current, setCurrent] = useState(0)
  const isReady = useIsReady()
  const list = useRef(null)
  const wasPressed = useRef(false)
  useEffect(() => {
    const items = [...list.current.children]
    const observer = new IntersectionObserver((entries) => {
      // The page also moves by itself when the dishes above arrive. After a press, only presses change the picture.
      if (wasPressed.current) return observer.disconnect()
      const entry = entries.find((item) => item.isIntersecting)
      if (entry) setCurrent(items.indexOf(entry.target))
      return undefined
    }, { rootMargin: '-50% 0px -50% 0px' })
    items.forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [])

  return (
    <section aria-labelledby="week-title" className="overflow-clip bg-coffee text-surface">
      <div className="mx-auto max-w-page px-4 py-16 md:px-6 lg:py-24">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-x-24">
          <Headline id="week-title" className="text-4xl md:text-5xl">A calmer week in your kitchen</Headline>
          <div className="week-frame grid min-w-0 items-center lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {steps.map((step, index) => <div key={step.title} data-current={index === current || undefined} className="scene week-scene"><Scene>{step.scene}</Scene></div>)}
          </div>
          <ol ref={list} className="min-w-0">
            {steps.map((step, index) => (
              <li key={step.title} className="border-t border-surface/20 last:border-b">
                <button type="button" disabled={!isReady} aria-pressed={index === current} onClick={() => { wasPressed.current = true; setCurrent(index) }} className="week-step group relative block w-full py-4 text-left lg:py-5 lg:pl-6">
                  <span className="block text-2xl font-medium">{step.title}</span>
                  <span className="mt-1 block max-w-form">{step.text}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

/** An example of what the website shows. The step's words already say it, so screen readers skip it. */
function Scene({ children }) {
  return (
    <div aria-hidden="true">
      <div className="rounded-dialog bg-surface p-6 text-ink shadow-float md:p-8">{children}</div>
      <p className="mt-3 text-sm">Example data</p>
    </div>
  )
}
