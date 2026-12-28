import { useEffect, useState } from 'react'
import { plans } from '@shared/plans.js'
import { ConfirmDialog } from '../../components/Dialog.jsx'
import { Field } from '../../components/Field.jsx'
import { Input, Switch } from '../../components/Inputs.jsx'
import { PageTitle } from '../../components/PageTitle.jsx'
import { QueryView } from '../../components/QueryView.jsx'
import { EmptyState } from '../../components/States.jsx'
import { Table } from '../../components/Table.jsx'
import { api } from '../../lib/api.js'
import { useAction, useAdminKitchens } from '../../lib/queries.js'

export default function Kitchens() {
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const [changing, setChanging] = useState(null)
  const kitchens = useAdminKitchens(search)
  const change = useAction((kitchen) => api.patch(`/admin/kitchens/${kitchen.id}/active`, { is_active: !kitchen.is_active }), {
    changes: 'admin',
    success: ({ kitchen }) => `${kitchen.name} is ${kitchen.is_active ? 'on' : 'switched off'}.`,
    onDone: () => setChanging(null),
  })

  // Search when the typing stops, not after every letter.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 300)
    return () => clearTimeout(timer)
  }, [text])

  return (
    <>
      <PageTitle title="Kitchens" />
      <Field label="Search" help="Kitchen, area, owner or email." className="mb-6 rounded-card bg-surface p-4 sm:max-w-form"><Input type="search" maxLength={80} value={text} onChange={(event) => setText(event.target.value)} /></Field>
      <QueryView query={kitchens}>
        {(list) => (list.length === 0 ? (
          <EmptyState title={search ? 'No kitchen matches' : 'No kitchens yet'}>{search ? 'Try a shorter word.' : 'Kitchens appear here when owners sign up.'}</EmptyState>
        ) : (
          <div className="rounded-card bg-surface px-4 py-2 md:p-8"><Table
            caption="Kitchens"
            rows={list}
            columns={[
              { key: 'name', label: 'Kitchen', lead: true, render: (kitchen) => <span dir="auto">{kitchen.name}{kitchen.area && <span className="block font-normal text-muted">{kitchen.area}</span>}</span> },
              { key: 'owner', label: 'Owner', render: (kitchen) => <span className="min-w-0"><span dir="auto" className="block">{kitchen.owner_name}</span><span className="block break-all text-muted">{kitchen.owner_email}</span></span> },
              { key: 'plan', label: 'Plan', render: (kitchen) => plans[kitchen.plan].name },
              { key: 'orders_count', label: 'Orders', number: true },
              { key: 'active', label: 'On or off', number: true, render: (kitchen) => <Switch label={`${kitchen.name} is on`} checked={kitchen.is_active} onChange={() => setChanging(kitchen)} /> },
            ]}
          /></div>
        ))}
      </QueryView>
      <ConfirmDialog
        open={changing !== null}
        onClose={() => setChanging(null)}
        onConfirm={() => change.mutate(changing)}
        loading={change.isPending}
        look={changing?.is_active ? 'danger' : 'main'}
        title={changing?.is_active ? `Switch off ${changing.name}?` : `Switch on ${changing?.name ?? ''}?`}
        confirmLabel={changing?.is_active ? 'Switch off' : 'Switch on'}
      >
        {changing?.is_active
          ? 'Its public menu is hidden and new orders are refused. The owner can still log in, and customers can still track old orders.'
          : 'Its public menu opens again and customers can order.'}
      </ConfirmDialog>
    </>
  )
}
