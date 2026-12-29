# Riders and deliveries

How an order gets from the kitchen to the customer. This is one part of the same website: the same accounts, database, live connection and design. The exact requests are in [API_CONTRACT.md](API_CONTRACT.md), and the reasons are in [DECISIONS.md](DECISIONS.md) (D167 to D184).

## The rules in short

1. There is exactly **one rider for each city** in `shared/places.js`: Shahkot, Faisalabad and Lahore. The server makes a missing rider account at its start. Nobody can add a second rider to a city: the database refuses it.
2. The **city of an order** is the city of the customer's address.
3. When the kitchen marks an order as ready, the backend asks the rider of that city. It asks only a rider who is active, available and not full.
4. If that rider cannot take it, the order **waits** and says why. The kitchen and the admin get a message. The order is never quietly given to a rider of another city.
5. Every change is checked by the backend and written to a history that nobody can edit or delete.

## The parts

| Part | Files | Depends on |
| --- | --- | --- |
| Steps and who may do them | `shared/delivery.js`, `shared/order-status.js` | nothing |
| Tables `riders`, `deliveries`, `order_events` | `backend/src/db/schema.sql`, `upgrade.js`, `riders.js`, `deliveries.js` | users, orders, kitchens |
| Riders: accounts, city, availability, place on the map | `backend/src/services/riders.js` | accounts |
| Deliveries: asking, answering, moving, giving to someone else | `backend/src/services/deliveries.js` | riders, orders, notifications |
| Order history and messages about it | `backend/src/services/order-events.js` | notifications |
| Conversations with the rider | `backend/src/services/conversations.js` | deliveries |
| Rider pages | `frontend/src/pages/rider/` | the rider API |
| Admin pages Riders and Deliveries | `frontend/src/pages/admin/` | the admin API |
| Delivery inside the order of the kitchen and of the customer | `OrderDrawer.jsx`, `portal/Order.jsx`, `components/DeliveryCard.jsx` | the order API |

## The steps

An order has one status, as before. While a rider has it, the delivery has its own, finer status.

| What the project asks for | Order | Delivery |
| --- | --- | --- |
| Order placed | `new` | |
| Order confirmed | `accepted` | |
| Order rejected | `rejected` | |
| Preparation started, preparing | `cooking` (the history line says "Preparation started") | |
| Ready for pickup | `ready` | |
| Rider assignment pending | `ready` | `pending` |
| Rider assigned | `ready` | `assigned` |
| Rider accepted | `ready` | `accepted` |
| Rider arrived at pickup | `ready` | `at_pickup` |
| Order picked up | `on_the_way` | `picked_up` |
| In transit | `on_the_way` | `in_transit` |
| Rider arrived at customer | `on_the_way` | `at_customer` |
| Delivery completed | `delivered` | `delivered` |
| Order cancelled | `cancelled` | `cancelled` |
| Delivery failed | `failed` | `failed` |
| Order reassigned | `ready` | `assigned` again (the history line says "Given to another rider") |
| Marked for return | `failed` | `returning` |
| Returned | `returned` | `returned` |

### Who may move a delivery

| From | To | Who |
| --- | --- | --- |
| `pending` | `assigned` | the system, the admin |
| `pending`, `assigned` | `accepted` | the rider |
| `assigned`, `accepted`, `at_pickup` | `pending` | the rider with a reason, the admin with a reason, the system |
| `accepted` | `at_pickup` | the rider |
| `at_pickup` | `picked_up` | the rider |
| `picked_up` | `in_transit` | the rider |
| `in_transit` | `at_customer` | the rider |
| `at_customer` | `delivered` | the rider |
| `picked_up`, `in_transit`, `at_customer` | `failed` | the rider with a reason, the admin with a reason |
| `picked_up`, `in_transit`, `at_customer` | `delivered` | the admin with a reason, when the rider's phone is dead |
| `failed` | `in_transit` | the rider, who tries again |
| `failed` | `returning` | the rider, the admin |
| `returning` | `returned` | the rider, the kitchen, the admin |
| before `picked_up` | `cancelled` | the kitchen and the admin, with a reason |

Everything else is refused with 409. Sending the same step twice answers with the current state and writes nothing.

### When something goes wrong

| What happens | What the website does |
| --- | --- |
| The rider says no | The order waits. This rider is not asked again by the system for it. The kitchen and the admin are told why |
| The rider does not answer for 10 minutes | The same |
| The rider goes offline before accepting | The same |
| The rider goes offline with food in the bag | The delivery stays with the rider. The kitchen and the admin are told, and the map shows how old the last place is |
| The rider cannot reach the kitchen | The rider gives the order back with a reason, and it waits |
| Nobody can take it | The admin gives it to a rider, or the kitchen presses "Deliver it myself". A rider of another city is possible only for the admin, with a reason |
| The customer cannot be reached | The rider marks the delivery as failed with a reason. Then: try again, or bring it back |
| The kitchen cancels before pickup | The rider is told and is free again |
| The customer cancels | Possible until the kitchen has answered, as before |

## Where the rider is

- The rider's own phone sends its place (GPS), and only while the rider has an accepted delivery. Nothing is made up.
- Only the last place is kept. It is deleted when the rider has no delivery on the road any more.
- It is shown to the customer of that order, to its kitchen, and to the admin. The public tracking link shows only the step, never the place.
- After two minutes without news the map says that the place is old.
- An arrival time is shown only when the place is fresh and exact enough. It is a rough guess from the straight distance to the middle of the customer's area, and the page says so.

## Conversations

Each order can have three: customer and kitchen (as before), customer and rider, kitchen and rider. The last two belong to one rider and open when that rider accepts. If the order is given to someone else, the old rider cannot open them any more, and the new rider starts with an empty one. When the delivery is over, they can be read but not written in.

## Honest limits

- A browser shares its place only over HTTPS or on `localhost`. A phone that opens `http://192.168…` gets no GPS. For real riders the website needs HTTPS.
- A web page can share the place only while it is open and the screen is on. Phones stop pages in the background. An app from an app store would be needed for more.
- Kitchens and customers have an area and a written address, but no exact point on the map. The two flags on the map stand in the middle of the area.
- There is no road map service, so there is no route along streets and no exact arrival time.
- Notifications appear on the website while it is open. There is no push message to a closed phone.
