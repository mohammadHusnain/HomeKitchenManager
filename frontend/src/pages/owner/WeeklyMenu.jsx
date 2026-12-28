import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { CopyPlus, Pencil, Plus } from 'lucide-react'
import { Alert } from '../../components/Alert.jsx'
import { Badge } from '../../components/Badge.jsx'
import { Button } from '../../components/Button.jsx'
import { Dialog } from '../../components/Dialog.jsx'
import { DishPhoto } from '../../components/Photo.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { ShareLink } from '../../components/ShareLink.jsx'
import { WeekGrid } from '../../components/WeekGrid.jsx'
import { WeekSwitch } from '../../components/WeekSwitch.jsx'
import { api } from '../../lib/api.js'
import { dateParam, longDate, mondayOf, shortDate, todayInPakistan } from '../../lib/dates.js'
import { useAction, useMenu } from '../../lib/queries.js'
import { AddToMenu, ChangeLimit } from './MenuForms.jsx'

const reasons = { hidden: 'was deleted', already_there: 'is already there', day_passed: 'the day has passed' }

export default function WeeklyMenu() {
  const [params, setParams] = useSearchParams()
  const today = todayInPakistan()
  const week = mondayOf(dateParam(params, 'week') ?? today)
  const menu = useMenu(week)
  const [adding, setAdding] = useState(null)
  const [editing, setEditing] = useState(null)
  const copy = useAction(() => api.post('/menu/copy-last-week', { week }), { changes: 'menu' })
  const changeWeek = (start) => { copy.reset(); setParams(start === mondayOf(today) ? {} : { week: start }) }

  return (
    <>
      <PageTitle title="Weekly menu" action={<Button icon={CopyPlus} loading={copy.isPending} loadingText="Copying…" onClick={() => copy.mutate()}>Copy last week</Button>} />
      <div className="mb-4"><WeekSwitch start={week} onChange={changeWeek} /></div>
      {copy.isSuccess && <CopyResult result={copy.data} />}
      <QueryView query={menu} rows={7}>
        {(data) => (
          <>
            <WeekGrid days={data.days} today={today} heading="h2">
              {(day) => <Day day={day} onAdd={() => setAdding(day.date)} onEdit={(item) => setEditing({ item, date: day.date })} />}
            </WeekGrid>
            <section aria-labelledby="share" className="mt-6 grid gap-6 rounded-dialog bg-turmeric p-6 md:p-8 lg:grid-cols-2 lg:items-center">
              <div>
                <h2 id="share" className="text-3xl">Share your menu</h2>
                <p className="mt-2">Send it on WhatsApp once. It always shows the next seven days.</p>
              </div>
              <ShareLink path={data.share_path} label="Your menu link" />
            </section>
          </>
        )}
      </QueryView>
      <Dialog open={adding !== null} onClose={() => setAdding(null)} title={adding ? `Add a dish on ${longDate(adding)}` : ''}>
        <AddToMenu date={adding} onDone={() => setAdding(null)} taken={menu.data?.days.find((day) => day.date === adding)?.items.map((item) => item.dish_id) ?? []} />
      </Dialog>
      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing ? `${editing.item.dish_name}, ${longDate(editing.date)}` : ''}>
        <ChangeLimit item={editing?.item} onDone={() => setEditing(null)} />
      </Dialog>
    </>
  )
}

function Day({ day, onAdd, onEdit }) {
  return (
    <div className="flex flex-col gap-3">
      {day.items.length === 0 && <p className="text-muted">{day.is_past ? 'No dishes' : 'No dishes yet'}</p>}
      <ul className="flex flex-col gap-3">
        {day.items.map((item) => (
          <li key={item.id}>{day.is_past ? <MenuItem item={item} /> : (
            // The whole dish is the button, so its name gets the full width of a narrow day.
            <button type="button" onClick={() => onEdit(item)} className="-m-1 block w-full min-w-0 rounded-card p-1 text-left transition-colors hover:bg-primary-tint">
              <MenuItem item={item} icon />
              <span className="sr-only">Change on {longDate(day.date)}</span>
            </button>
          )}</li>
        ))}
      </ul>
      {!day.is_past && <Button look="quiet" icon={Plus} className="self-start xl:w-full" aria-label={`Add a dish on ${longDate(day.date)}`} onClick={onAdd}>Add</Button>}
    </div>
  )
}

function MenuItem({ item, icon = false }) {
  return (
    <span className="flex min-w-0 items-center gap-3 xl:flex-col xl:items-stretch xl:gap-2">
      <span className="size-16 shrink-0 overflow-hidden rounded-control xl:aspect-4/3 xl:size-auto"><DishPhoto dish={item} sizes="(min-width: 80rem) 130px, 64px" className={item.is_hidden ? 'opacity-50' : undefined} /></span>
      <span className="min-w-0">
        <span dir="auto" title={item.dish_name} className="line-clamp-3 font-semibold">{item.dish_name}</span>
        <span className="flex items-center gap-2 text-sm text-muted">{item.portions_ordered} of {item.portion_limit} sold{icon && <Pencil aria-hidden="true" className="size-3 shrink-0" />}</span>
        {item.is_hidden ? <Badge>Deleted dish</Badge> : item.portions_left === 0 && <Badge tone="good">Sold out</Badge>}
      </span>
    </span>
  )
}

function CopyResult({ result }) {
  const count = result.copied_count
  return (
    <div role="status" className="mb-6">
      <Alert tone={count > 0 ? 'good' : 'attention'} title={count === 0 ? 'Nothing was copied' : count === 1 ? '1 dish was copied' : `${count} dishes were copied`}>
        {result.skipped.length > 0 && (
          <>
            Not copied:
            <ul className="list-inside list-disc">
              {result.skipped.map((item) => <li key={item.date + item.dish_name}>{item.dish_name} on {shortDate(item.date)}: {reasons[item.reason]}</li>)}
            </ul>
          </>
        )}
      </Alert>
    </div>
  )
}
