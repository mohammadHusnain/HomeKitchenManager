// Puts one sample kitchen with three dishes into every area: npm run sample-kitchens
// It only adds. Accounts, kitchens and orders that are already there stay as they are, and an area that has its sample kitchen is left out.
// The kitchens are fictional and marked as demo kitchens, so the website says that their prices are examples.
import { sevenDays } from '../../shared/dates.js'
import { cities, placeName } from '../../shared/places.js'
import { closeDatabase, transaction } from './db/connection.js'
import { findUserByEmail } from './db/users.js'
import { createKitchen, kitchens } from './demo-data.js'
import { today } from './lib/clock.js'
import { credentialsFile, newPassword, saveCredentials } from './lib/secrets.js'
import { hashPassword } from './services/accounts.js'
import * as menu from './services/menu.js'

// The twenty dishes with their own photo, and what their ingredients cost.
const cookbook = kitchens.slice(0, 2).flatMap(({ dishes, ingredients }) => dishes.map((dish) => ({ ...dish, ingredients })))
  // The demo sells this tea at a loss on purpose. A sample kitchen earns on every dish.
  .map((dish) => (dish.photo === 'masala-chai' ? { ...dish, price: 90 } : dish))
const isMain = ({ category }) => ['rice', 'curry', 'barbecue'].includes(category)
const mains = cookbook.filter(isMain)
const sides = cookbook.filter((dish) => !isMain(dish))

const firstNames = `Nasreen Imran Shazia Tariq Rukhsana Kashif Farzana Adnan Samina Waqas Nadia Asif Parveen Junaid Saima Rizwan Uzma Faisal Kausar Naveed Tahira Shahid Bushra Kamran Robina
  Irfan Humaira Zahid Naila Yasir Shabana Arshad Fouzia Nadeem Mehwish Saqib Amna Khalid Sumaira Danish Iram Sajid Lubna Fahad Nighat Aamir Sobia Zeeshan Razia Haroon
  Maria Majid Aneela Babar Tehmina Salman Rahila Atif Ghazala Noman Kiran Shoaib Mussarat Umair Riffat Talha Sidra Ehsan Farah Jawad Noreen Arif Komal Mubashir Zubaida`.split(/\s+/)
const lastNames = ['Akhtar', 'Ali', 'Bibi', 'Hussain', 'Begum', 'Mahmood', 'Shah', 'Iqbal']
const kinds = ['Kitchen', 'Handi', 'Rasoi', 'Table', 'Dastarkhwan']
const themes = ['aubergine', 'coriander', 'indigo', 'brick', 'teal', 'charcoal']

/** "shahkot/chak-44-rb" has the login chak-44-rb.shahkot@example.com. Nobody can receive mail at example.com. */
const emailOf = (area) => `${area.id.split('/').toReversed().join('.')}@example.com`

function planFor(area, index) {
  const first = firstNames[index % firstNames.length]
  const dishes = [mains[index % mains.length], mains[(index + 4) % mains.length], sides[index % sides.length]].map((dish) => ({ ...dish, price: dish.price + (index % 4) * 10 }))
  const name = `${first}'s ${kinds[index % kinds.length]}`
  return {
    owner: { owner_name: `${first} ${lastNames[index % lastNames.length]}`, kitchen_name: name, place: area.id, email: emailOf(area) },
    // All of them have the same made-up number, so nobody's real phone rings.
    settings: { name, phone: '+923001234567', place: area.id, delivery_km: 5, delivery_fee_paisa: 5000 + (index % 3) * 2500, closing_time: '21:00', menu_theme: themes[index % themes.length] },
    plan: 'free',
    ingredients: Object.fromEntries(dishes.flatMap((dish) => Object.keys(dish.recipe).map((ingredient) => [ingredient, dish.ingredients[ingredient]]))),
    dishes,
  }
}

/** Returns how many kitchens were added. */
export async function addSampleKitchens() {
  // One password for all of them, so that any kitchen can be shown quickly.
  const password = newPassword()
  const hash = await hashPassword(password)
  // One transaction: if anything fails, nothing is saved.
  const added = transaction(() => cities.flatMap((city) => city.areas).map(planFor).filter((plan) => !findUserByEmail(plan.owner.email)).map((plan) => {
    const { kitchen, dishIds } = createKitchen(plan, hash)
    for (const menu_date of sevenDays(today())) for (const dish_id of dishIds) menu.add(kitchen, { dish_id, menu_date, portion_limit: 20 })
    return plan
  }))
  for (const { owner } of added) saveCredentials(`${owner.kitchen_name}, ${placeName(owner.place)} (sample)`, owner.email, password)
  return added.length
}

if (import.meta.main) {
  const count = await addSampleKitchens()
  menu.renewDemoMenus()
  console.log(count ? `Added ${count} sample kitchens. Their emails and the password are in ${credentialsFile}` : 'Every area already has its sample kitchen. Nothing was added.')
  closeDatabase()
}
