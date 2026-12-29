import { placeName } from '../../../shared/places.js'
import { all, one, run } from './connection.js'

export const findKitchen = (id) => one('SELECT * FROM kitchens WHERE id = ?', id)
export const findKitchenOfOwner = (ownerId) => one('SELECT * FROM kitchens WHERE owner_id = ?', ownerId)
export const findKitchenBySlug = (slug) => one('SELECT * FROM kitchens WHERE slug = ?', slug)
export const listOpenKitchens = () => all('SELECT * FROM kitchens WHERE is_active = 1 ORDER BY name COLLATE NOCASE')

export const insertKitchen = (ownerId, { name, slug, place }) => run('INSERT INTO kitchens (owner_id, name, slug, place, area) VALUES (?, ?, ?, ?, ?)', ownerId, name, slug, place, placeName(place))

export const updateKitchen = (id, values) => run(
  'UPDATE kitchens SET name = ?, phone = ?, place = ?, area = ?, address = ?, delivery_km = ?, delivery_fee_paisa = ?, closing_time = ?, menu_theme = ? WHERE id = ?',
  values.name, values.phone, values.place, placeName(values.place), values.address ?? '', values.delivery_km, values.delivery_fee_paisa, values.closing_time, values.menu_theme, id,
)
/** What a new kitchen has already done. */
export const findFirstSteps = (id) => one(`
  SELECT EXISTS (SELECT 1 FROM ingredients WHERE kitchen_id = k.id AND is_hidden = 0) AS ingredients, EXISTS (SELECT 1 FROM dishes WHERE kitchen_id = k.id AND is_hidden = 0) AS dish,
    k.phone <> '' AS details, EXISTS (SELECT 1 FROM menu_items WHERE kitchen_id = k.id) AS menu
  FROM kitchens k WHERE k.id = ?`, id)
export const listDemoKitchens = () => all('SELECT * FROM kitchens WHERE is_demo = 1 AND is_active = 1')
export const setPlan = (id, plan) => run('UPDATE kitchens SET plan = ? WHERE id = ?', plan, id)
export const setActive = (id, isActive) => run('UPDATE kitchens SET is_active = ? WHERE id = ?', isActive ? 1 : 0, id)
/** Its dishes and prices are examples, and the website says so. */
export const markAsDemo = (id) => run('UPDATE kitchens SET is_demo = 1 WHERE id = ?', id)

const forAdmin = `
  SELECT k.id, k.name, k.slug, k.area, k.plan, k.is_active, u.name AS owner_name, u.email AS owner_email,
    (SELECT COUNT(*) FROM orders o WHERE o.kitchen_id = k.id) AS orders_count
  FROM kitchens k JOIN users u ON u.id = k.owner_id`

export const findKitchenForAdmin = (id) => one(`${forAdmin} WHERE k.id = ?`, id)

export function searchKitchens(text) {
  // % and _ have a special meaning in LIKE, so a typed one is marked with a backslash.
  const like = `%${text.replace(/[\\%_]/g, '\\$&')}%`
  return all(`${forAdmin}
    WHERE k.name LIKE ? ESCAPE '\\' OR k.area LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\'
    ORDER BY k.name COLLATE NOCASE`, like, like, like, like)
}

export const countKitchens = () => one(`
  SELECT COUNT(*) AS total, COALESCE(SUM(is_active), 0) AS active, COALESCE(SUM(plan = 'pro'), 0) AS pro FROM kitchens`)
