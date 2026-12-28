import { useEffect, useRef, useState } from 'react'
import { Link2 } from 'lucide-react'
import { StatusBadge } from '../../components/Badge.jsx'
import { Money } from '../../components/Money.jsx'
import { Photo } from '../../components/Photo.jsx'
import { PriceBar } from '../../components/PriceBar.jsx'
import { Headline } from '../../components/Reveal.jsx'
import { StatNumber } from '../../components/StatNumber.jsx'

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
          <li key={day} className="flex items-center gap-4 border-b border-line py-3 first:pt-0 last:border-0 last:pb-0">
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
        <p className="flex items-center gap-3 rounded-full bg-page px-4 py-3 font-semibold"><Link2 className="size-icon shrink-0 text-primary" /><span className="truncate">your-website/k/your-kitchen</span></p>
        <div className="aspect-4/3 overflow-hidden rounded-card"><Photo name="chicken-karahi" sizes="(min-width: 64rem) 480px, 86vw" /></div>
        <p className="flex items-center justify-between gap-4 text-xl font-medium"><span>Chicken karahi</span><Money paisa={48000} /></p>
      </div>
    ),
  },
  {
    title: 'Cook the right amount',
    text: 'Orders stop at your limit and at your closing time. You see how many portions of each dish to make.',
    scene: (
      <div className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-4"><StatNumber large label="Portions to cook today">29</StatNumber><StatusBadge status="cooking" /></div>
        <ul>{toCook.map(([name, count]) => <li key={name} className="flex justify-between gap-4 border-t border-line py-3 text-lg"><span>{name}</span><span className="font-semibold tabular-nums">{count}</span></li>)}</ul>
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
            <li key={name}>
              <span className="flex justify-between gap-4"><span>{name}</span><Money paisa={profit} className="font-semibold" /></span>
              <span className="mt-1 block h-2 origin-left rounded-full bg-coriander" style={{ transform: `scaleX(${share})` }} />
            </li>
          ))}
        </ul>
        <PriceBar price={3680000} cost={2431000} priceLabel="sales" />
      </div>
    ),
  },
]

/** The words scroll. On computers, the picture beside them stays and changes with the step in the middle of the screen. */
export function WeekStory() {
  const [current, setCurrent] = useState(0)
  const list = useRef(null)
  useEffect(() => {
    const items = [...list.current.children]
    const observer = new IntersectionObserver((entries) => {
      const entry = entries.find((item) => item.isIntersecting)
      if (entry) setCurrent(items.indexOf(entry.target))
    }, { rootMargin: '-50% 0px -50% 0px' })
    items.forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [])

  return (
    <section aria-labelledby="week-title" className="bg-coriander text-surface">
      <div className="mx-auto max-w-page px-4 py-24 md:px-6 lg:pt-32 lg:pb-0">
        <Headline id="week-title" className="max-w-menu text-5xl">A calmer week in your kitchen</Headline>
        <div className="mt-12 grid gap-12 lg:mt-0 lg:grid-cols-2 lg:gap-24">
          <div className="relative min-w-0">
            <div aria-hidden="true" className="absolute inset-y-0 left-0 hidden w-1 rounded-full bg-surface/20 lg:block"><div className="fill size-full rounded-full bg-turmeric" /></div>
            <ol ref={list} className="flex flex-col gap-16 lg:gap-0">
              {steps.map((step) => (
                <li key={step.title} className="week-step flex min-w-0 flex-col justify-center gap-6 lg:pl-12">
                  <div>
                    <h3 className="text-3xl md:text-4xl">{step.title}</h3>
                    <p className="mt-4 max-w-form text-lg">{step.text}</p>
                  </div>
                  <Scene className="lg:hidden">{step.scene}</Scene>
                </li>
              ))}
            </ol>
          </div>
          <div className="hidden lg:block">
            <div className="week-frame sticky top-0 grid items-center">
              {steps.map((step, index) => <div key={step.title} data-current={index === current || undefined} className="scene week-scene"><Scene>{step.scene}</Scene></div>)}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/** An example of what the website shows. The step's words already say it, so screen readers skip it. */
function Scene({ className, children }) {
  return (
    <div aria-hidden="true" className={className}>
      <div className="rounded-dialog bg-surface p-6 text-ink shadow-float md:p-8">{children}</div>
      <p className="mt-3 text-sm">Example data</p>
    </div>
  )
}
