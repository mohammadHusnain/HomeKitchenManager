# Design system

The rules for every screen. Values live in one file: `frontend/src/styles/theme.css`. Components use the names from that file and never a direct color, font or size. `tests/unit/design-rules.test.js` fails if one does.

See every component in every state at `/dev/components` while `npm run dev` is running. The production build does not contain that page.

## The idea

Food first: large photos, very large plain type and three strong colors. The numbers stay calm and exact. The audience is a home cook on a phone in a busy kitchen, and a customer who opened a WhatsApp link.

**The price bar is the signature.** One bar splits the selling price into ingredients, packaging, other cost and profit. It appears on the landing page, in the dish list, in the dish editor and in reports. **The green dot is the mark of the brand:** the knob on the pot of the logo, and the end of a large headline.

## Colors

| Name | Value | Job |
| --- | --- | --- |
| `coffee` | #5C3B29 | Main buttons, links, selected items, ingredient cost, large panels |
| `latte` | #E3C49A | Second panels, packaging cost and "needs attention". Never as text on white |
| `leaf` | #48703F | Profit, paid, delivered, success. The touch of green |
| `matcha` | #8FAE66 | Only the dot after a headline, the knob of the logo and small lines. Never as text on a light background |
| `night` | #26160E | Sidebar, footer, the last section |
| `ink`, `muted` | #2A1A11, #6B584B | Main and secondary text |
| `control` | #8B7665 | Borders of inputs, and "other cost" in the price bar |
| `line` | #E9DCCB | Dividers and card borders |
| `page`, `surface` | #F7EEE2, #FFFCF7 | Page background and cards |
| `danger` | #B3261E | Errors, losses, reject and cancel |

`primary` is the color that a kitchen can change. It is coffee everywhere except on a public menu, where `data-theme` sets one of six presets. White text passes 4.5 to 1 on all six.

Text on latte is always `ink`, never `muted`. A dark area gets the class `on-dark`, so the focus ring turns latte.

A color never carries a meaning alone. A word, an icon or a number always says the same thing.

## Type, spacing and shape

| Item | Rule |
| --- | --- |
| Font | DM Sans for everything. 400 for text, 500 for headings, 600 for labels. Equal-width digits in tables |
| Sizes | Computers: 13, 14, 16, 18, 20, 24, 32 px, and three large sizes that grow with the screen (`5xl`, `6xl`, `display`). Phones and tablets: normal text is 15 px and text in inputs 16 px |
| Spacing | 4, 8, 12, 16, 18, 20, 28, 40, 52, 64, 80, 96 px. No other step exists in the theme. The inside of a card is `card` (16 px), a row of a table is `row` (8 px) |
| Corners | 8 px controls, 14 px cards, 18 px large panels and dialogs. Buttons are fully round |
| Controls | 36 px high on computers, 40 px on phones and tablets, so a thumb can hit them |
| Changing a size | Only in `theme.css`. A page never makes its own, so all pages stay equally compact |
| Breakpoints | 640, 768, 1024, 1280 px, designed from 360 px upward |

## Motion

- The hero and the account pages build up once when they open: lines rise and the form follows. Text only moves and never fades.
- The picture beside an account form answers to the form (`pages/account/scenes.jsx`). Log in: the lid of the pot opens with every answer, and falls shut after a wrong password. Register as a customer: every right answer puts a bowl on the thali. Register a kitchen: the sign of the shop shows the name while it is typed, and the shop opens when the form is complete.
- Every section of the landing page has one movement of its own that says what the section is about: order tickets hang on a rail, bowls roll along the line of dishes, a line leads from the nearest kitchen to the chosen village, dishes glide to their new places, the three best dishes stand on steps, the costs fall onto a pile, checks are drawn, a lid slides off the pan.
- Between two states of a page the browser makes the movement itself (`viewTransition`, `lib/morph.js`). The header stays still.

- 120 ms for feedback, 200 ms for menus, 400 ms for a reveal, 700 ms for a scene. One easing curve.
- Animate only opacity, transform, clip-path and color. The one exception is the line on the map, which is drawn. All of it is in `styles/motion.css`, `styles/account.css` and `styles/map.css`.
- Scroll effects are CSS scroll timelines, so no script runs while scrolling. A browser without them shows the finished state.
- Cards lean toward a mouse (`lib/useTilt.js`), never toward a finger.
- With reduced motion, nothing moves, nothing is hidden and the film waits for a click.
- The app pages are for work, so they have no reveals and no tilt.
- Not used: dark mode, gradients, scroll hijacking, spinners, shimmer, animation libraries.

## Every page has its own shape

| Page | Shape |
| --- | --- |
| Dashboard | Kitchen tickets on coffee beside a large latte number |
| Orders | Tickets for what to cook, then one table |
| Weekly menu | Seven columns with photos, and a latte band with the link |
| Dishes | Photo cards with the profit as the largest number |
| Dish editor | Form with an own photo or the photo library, and the price panel beside it |
| Ingredients | A green panel to add one, then a plain price list |
| Profit report | One large green or red number, then the chart and the table |
| Settings | Form with a live menu preview, and the plan on black |
| Admin | Three colored numbers, then messages or kitchens. Riders are three cards, deliveries one table |
| Rider: deliveries | The question to answer first, then what is on the road, then what waits |
| One delivery | The next step with its button on top, then the map, the two addresses and the bag, the history last |
| Public menu | A header in the kitchen's color, photo cards, a bar with the total |
| Track order | Steps beside a paper receipt |
| Login, sign up | Form beside a picture that answers to it: a pot with a lid, a thali or a small shop. On a phone the picture is a band above the form |
| How it works, pricing, contact | Very large headline, colored panels, plain rows |

## Words

- Say what happens: "Save dish", not "Submit".
- An error says what is wrong and what to do next.
- Never invent customers, reviews, ratings or prices. Example data says "example", and demo kitchens say that they are demos.

## Components

| Component | Example |
| --- | --- |
| Button | `<Button icon={Plus} loading={isSaving}>Save dish</Button>` with `look="main"`, `"light"`, `"accent"`, `"quiet"` or `"danger"`. Give it `to` and it becomes a link |
| IconButton | `<IconButton label="Edit Chicken biryani" icon={Pencil} />` |
| TextLink | `<TextLink to="/pricing">See the plans</TextLink>` |
| Field with an input | `<Field label="Name" help="..." error={errors.name}><Input /></Field>` |
| Input, Textarea, Select | Used inside a Field, which connects the label, help and error |
| NumberInput | `<NumberInput before="Rs" after="per kg" value={price} onChange={setPrice} />`, or `steps` for plus and minus |
| Checkbox, Switch | `<Switch label="Dish is active" checked={active} onChange={setActive} />` |
| Card | `<Card title="Recipe">...</Card>` |
| Table | `<Table caption="Dishes" columns={columns} rows={dishes} />`. On phones it becomes a list of cards |
| Badge, StatusBadge, DeliveryBadge, RiderBadge | `<Badge tone="good">Pro plan</Badge>`, `<StatusBadge status="cooking" />`, `<DeliveryBadge status="in_transit" />`, `<RiderBadge status="offline" />` |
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
| OrderSteps | `<OrderSteps status="cooking" live />`. `delivery` adds what the rider does |
| DeliveryCard | The rider's part of an order, for its customer and its kitchen |
| DeliveryFacts | Kitchen, customer and bag, for the rider and the admin |
| Tracking | `<Tracking delivery={delivery} />`: the map, how old the place is, and roughly how long |
| EventList | `<EventList events={order.events} />`: what happened, when, who and why |
| ReasonDialog | `<ReasonDialog open={open} choices={['The kitchen is closed']} onConfirm={send} />` asks why, with ready answers |
| PasswordCard | The form for a new password, for customers and riders |
| ThemePicker | `<ThemePicker value={theme} onChange={setTheme} />` |
| DishPhoto, Photo | `<DishPhoto dish={dish} sizes="96px" />` shows the photo that the owner chose, or the drawing of the category |
| Plate | `<Plate name="biryani" sizes="38rem" />`, a bowl without its background |
| Logo, LogoMark | `<Logo tone="light" />` on dark backgrounds |
| Reveal, Headline, Dot | `<Headline className="text-6xl">Sell what you cook</Headline>` arrives word by word |
| DishDialog | The details of a dish on the landing page |
| MenuDish | One dish on the public menu, with plus and minus |
| Avatar | `<Avatar person={user} />`. Without a picture it shows the first letters |
| GoogleButton | The only place with the colors of Google, because their rules ask for it |
| DishGrid | Dish cards in the portal. On phones the photo is small and stands beside the text |
| CategoryPicture | `<CategoryPicture category="rice" className="size-16" />` |
| PublicHeader, PublicFooter, Sidebar, BottomBar | Used only by the layouts |
| PageTitle | `<PageTitle title="Dishes" action={<Button>Add dish</Button>} />`. It also names the browser tab |

## Layouts

| Layout | Pages | Frame |
| --- | --- | --- |
| `PublicLayout` | Website, login, sign up | Header and footer |
| `OwnerLayout` | `/app` | 216 px dark sidebar from 1024 px. Below that a bottom bar: Dashboard, Menu, Orders, Dishes, More |
| `AdminLayout` | `/admin` | The same frame with the admin links |
| `RiderLayout` | `/rider` | The same frame with four links. It shares the rider's place on every page while a delivery runs, and says so on top |
| `PortalLayout` | `/portal` | The same frame with the five links of the customer, and the cart in the bar on top (`TopBar`, with the bell, for all roles) |
