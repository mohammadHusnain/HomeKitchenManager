# Design system

The rules for every screen. Values live in one file: `frontend/src/styles/theme.css`. Components use the names from that file and never a direct color, font or size. `tests/unit/design-rules.test.js` fails if one does.

See every component in every state at `/dev/components` while `npm run dev` is running. The production build does not contain that page.

## The idea

A well-kept recipe notebook: warm, clear and exact about numbers. The audience is a home cook on a phone in a busy kitchen, and a customer who opened a WhatsApp link.

**The price bar is the signature.** One bar splits the selling price into ingredients, packaging, other cost and profit. It appears on the landing page, in the dish list, in the dish editor and in reports.

## Colors

| Name | Value | Job |
| --- | --- | --- |
| `aubergine` | #5A1E46 | Main buttons, links, selected items, ingredient cost |
| `turmeric` | #F2B12E | Packaging cost and "needs attention". Never as text on white |
| `coriander` | #2F6F4E | Profit, paid, delivered, success |
| `ink`, `muted` | #241A21, #6B5F67 | Main and secondary text |
| `control` | #8A7F87 | Borders of inputs, and "other cost" in the price bar |
| `line` | #E4DEE2 | Dividers and card borders |
| `page`, `surface` | #FAF9FB, #FFFFFF | Page background and cards |
| `danger` | #B3261E | Errors, losses, reject and cancel |

`primary` is the color that a kitchen can change. It is aubergine everywhere except on a public menu, where `data-theme` sets one of six presets. White text passes 4.5 to 1 on all six.

A color never carries a meaning alone. A word, an icon or a number always says the same thing.

## Type, spacing and shape

| Item | Rule |
| --- | --- |
| Headings | Bricolage Grotesque 700 |
| Text and numbers | Source Sans 3, 400 and 600. Equal-width digits in tables |
| Sizes | 14, 16, 18, 22, 28, 36, 48, 64 px. Text on public pages is never below 16, except short labels |
| Spacing | 4, 8, 12, 16, 24, 32, 48, 64, 96 px. No other step exists in the theme |
| Corners | 6 px controls, 10 px cards, 16 px dialogs |
| Controls | 44 px high, so a thumb can hit them |
| Breakpoints | 640, 768, 1024, 1280 px, designed from 360 px upward |

## Motion

- 120 ms for feedback, 200 ms for menus, 400 ms for one reveal per section. One easing curve.
- Animate only opacity, transform and color.
- Two glows are allowed: a soft ring when the main button is hovered, and a slow pulse on the current step of a live order.
- With reduced motion, nothing moves.
- The complete list of motion is the table in Prompt 6 of `docs/BLUEPRINT.md`. Anything else changes at once.
- Not used: dark mode, gradients, parallax, scroll hijacking, spinners, shimmer.

## Words

- Say what happens: "Save dish", not "Submit".
- An error says what is wrong and what to do next.
- Never invent customers, reviews, ratings or prices. Demo data says "Sample".

## Components

| Component | Example |
| --- | --- |
| Button | `<Button icon={Plus} loading={isSaving}>Save dish</Button>` with `look="main"`, `"quiet"` or `"danger"`. Give it `to` and it becomes a link |
| IconButton | `<IconButton label="Edit Chicken biryani" icon={Pencil} />` |
| TextLink | `<TextLink to="/pricing">See the plans</TextLink>` |
| Field with an input | `<Field label="Name" help="..." error={errors.name}><Input /></Field>` |
| Input, Textarea, Select | Used inside a Field, which connects the label, help and error |
| NumberInput | `<NumberInput before="Rs" after="per kg" value={price} onChange={setPrice} />`, or `steps` for plus and minus |
| Checkbox, Switch | `<Switch label="Dish is active" checked={active} onChange={setActive} />` |
| Card | `<Card title="Recipe">...</Card>` |
| Table | `<Table caption="Dishes" columns={columns} rows={dishes} />`. On phones it becomes a list of cards |
| Badge, StatusBadge | `<Badge tone="good">Pro plan</Badge>`, `<StatusBadge status="cooking" />` |
| Money | `<Money paisa={13500} />` shows Rs 135. The only way to show rupees |
| StatNumber | `<StatNumber label="Profit" tone="good"><Money paisa={540000} /></StatNumber>` |
| StatRow | `<StatRow>...</StatRow>` around several StatNumbers. One that does not fit moves to the next line |
| PriceBar | `<PriceBar price={40000} ingredients={23000} packaging={2000} other={1500} />`. A price below cost shows the loss |
| Toast | `const toast = useToast(); toast.good('Dish saved.')` |
| Alert | `<Alert tone="attention" title="This dish loses money">You can still sell it.</Alert>` |
| EmptyState, ErrorState, Skeleton | One clear next step, a "Try again" button, and quiet blocks while loading |
| Dialog, ConfirmDialog, Drawer | `<Dialog open={open} onClose={close} title="Add an ingredient">...</Dialog>`. Escape closes them and focus returns |
| Tabs | `<Tabs label="Day" items={days} value={day} onChange={setDay} panelId="dishes" />` |
| WeekGrid | `<WeekGrid days={days} today={today}>{(day) => ...}</WeekGrid>`: seven columns on computers, a list on phones |
| OrderSteps | `<OrderSteps status="cooking" live />` |
| ThemePicker | `<ThemePicker value={theme} onChange={setTheme} />` |
| CategoryPicture | `<CategoryPicture category="rice" className="size-16" />` |
| PublicHeader, PublicFooter, Sidebar, BottomBar | Used only by the layouts |
| PageTitle | `<PageTitle title="Dishes" action={<Button>Add dish</Button>} />`. It also names the browser tab |

## Layouts

| Layout | Pages | Frame |
| --- | --- | --- |
| `PublicLayout` | Website, login, sign up | Header and footer |
| `OwnerLayout` | `/app` | 240 px sidebar from 1024 px. Below that a bottom bar: Dashboard, Menu, Orders, Dishes, More |
| `AdminLayout` | `/admin` | The same frame with the admin links |
