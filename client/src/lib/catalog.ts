import { DEPARTMENTS, DEPT_BY_ID } from './departments';
import type {
  CenterProduct,
  DepartmentId,
  Ingredient,
  MarkdownConfigState,
  MarkdownEvent,
  MarkdownItem,
  MarkdownOutcome,
  PrepWindow,
  Product,
  PullLocation,
  ShrinkEntry,
  Store,
  Supplier,
  SupplierAttribution,
  YieldTrack,
} from './types';

// ---- Suppliers / brands -----------------------------------------------
export const SUPPLIERS: Supplier[] = [
  { id: 'greenline', name: 'GreenLine Farms', brand: 'GreenLine' },
  { id: 'freshco', name: 'FreshCo Produce', brand: 'FreshCo' },
  { id: 'primecut', name: 'PrimeCut Meats', brand: 'PrimeCut' },
  { id: 'ranchers', name: 'Ranchers Reserve', brand: 'Ranchers' },
  { id: 'oceanbest', name: 'OceanBest Seafood', brand: 'OceanBest' },
  { id: 'gulfcatch', name: 'Gulf Catch Co', brand: 'Gulf Catch' },
  { id: 'hearthstone', name: 'Bakery Source Co', brand: 'HearthStone' },
  { id: 'delisupply', name: 'Deli Supply Partners', brand: "Boar's Choice" },
  { id: 'pantrypro', name: 'PantryPro Distribution', brand: 'PantryGold' },
  { id: 'snacknation', name: 'SnackNation', brand: 'CrispClub' },
  { id: 'wellbeing', name: 'WellBeing Brands', brand: 'PureCare' },
  { id: 'beverageco', name: 'BeverageCo', brand: 'FizzUp' },
  // Center Store DSD (direct-store-delivery) vendors
  { id: 'sunrise', name: 'Sunrise Baking Co', brand: 'Sunrise' },
  { id: 'goldenloaf', name: 'Golden Loaf', brand: 'Golden Loaf' },
  { id: 'dairyvalley', name: 'Dairy Valley', brand: 'Dairy Valley' },
  { id: 'frostline', name: 'FrostLine Foods', brand: 'FrostLine' },
  { id: 'delifresh', name: 'DeliFresh Packaged', brand: 'DeliFresh' },
  { id: 'sweettooth', name: 'SweetTooth Co', brand: 'SweetTooth' },
  { id: 'pawpantry', name: 'PawPantry', brand: 'PawPantry' },
];
export const SUPPLIER_BY_ID: Record<string, Supplier> = Object.fromEntries(SUPPLIERS.map((s) => [s.id, s]));

// Fill supplier_name + brand_name from supplier_id on any attributed record.
function attachSupplier<T extends SupplierAttribution>(x: T): T {
  if (x.supplier_id) {
    const s = SUPPLIER_BY_ID[x.supplier_id];
    if (s) {
      x.supplier_name = s.name;
      x.brand_name = s.brand;
    }
  }
  return x;
}

export const STORES: Store[] = [
  { id: 'store-1288', name: 'Publix #1288', city: 'Lakeland, FL' },
  { id: 'store-0642', name: 'Publix #0642', city: 'Tampa, FL' },
  { id: 'store-1455', name: 'Publix #1455', city: 'Orlando, FL' },
];
export const PRIMARY_STORE = 'store-1288';

// ---- Ingredients -------------------------------------------------------
export const INGREDIENTS: Ingredient[] = [
  { id: 'turkey', name: 'Turkey breast', unit: 'lb', unit_cost: 8.99 },
  { id: 'ham', name: 'Ham', unit: 'lb', unit_cost: 7.49 },
  { id: 'italian_meats', name: 'Italian meats (salami/capicola)', unit: 'lb', unit_cost: 9.49 },
  { id: 'chicken_tenders', name: 'Chicken tenders', unit: 'lb', unit_cost: 6.49 },
  { id: 'provolone', name: 'Provolone', unit: 'slice', unit_cost: 0.18 },
  { id: 'swiss', name: 'Swiss', unit: 'slice', unit_cost: 0.2 },
  { id: 'sub_roll', name: 'Sub rolls', unit: 'ea', unit_cost: 0.55 },
  { id: 'lettuce', name: 'Lettuce', unit: 'head', unit_cost: 1.29 },
  { id: 'tomato', name: 'Tomato', unit: 'ea', unit_cost: 0.45 },
  { id: 'onion', name: 'Onion', unit: 'ea', unit_cost: 0.35 },
  { id: 'condiments', name: 'Condiments', unit: 'portion', unit_cost: 0.1 },
  { id: 'flour', name: 'Bread flour', unit: 'lb', unit_cost: 0.55 },
  { id: 'butter', name: 'Butter', unit: 'lb', unit_cost: 3.2 },
  { id: 'sugar', name: 'Sugar', unit: 'lb', unit_cost: 0.8 },
  { id: 'eggs', name: 'Eggs', unit: 'ea', unit_cost: 0.22 },
  { id: 'choc_chips', name: 'Chocolate chips', unit: 'lb', unit_cost: 4.5 },
];
export const INGREDIENT_BY_ID: Record<string, Ingredient> = Object.fromEntries(
  INGREDIENTS.map((i) => [i.id, i])
);

// Attach supplier/brand to each ingredient record.
{
  const BAKERY_ING = new Set(['flour', 'butter', 'sugar', 'eggs', 'choc_chips']);
  const PRODUCE_ING = new Set(['lettuce', 'tomato', 'onion']);
  for (const ing of INGREDIENTS) {
    ing.supplier_id = BAKERY_ING.has(ing.id) ? 'hearthstone' : PRODUCE_ING.has(ing.id) ? 'freshco' : 'delisupply';
    ing.product_group = ing.name;
    attachSupplier(ing);
  }
}

// ---- Prep windows ------------------------------------------------------
export const PREP_WINDOWS: PrepWindow[] = [
  // Deli
  { key: 'deli-lunch', department_id: 'deli', label: 'Lunch rush', startHour: 11, endHour: 14, readyByHour: 10.75 },
  { key: 'deli-afternoon', department_id: 'deli', label: 'Afternoon', startHour: 14, endHour: 17, readyByHour: 13.75 },
  { key: 'deli-evening', department_id: 'deli', label: 'Evening', startHour: 17, endHour: 20, readyByHour: 16.75 },
  // Bakery
  { key: 'bak-morning', department_id: 'bakery', label: 'Morning bake', startHour: 7, endHour: 11, readyByHour: 6.0 },
  { key: 'bak-midday', department_id: 'bakery', label: 'Midday replenish', startHour: 11, endHour: 16, readyByHour: 11.0 },
];
export const WINDOW_BY_KEY: Record<string, PrepWindow> = Object.fromEntries(
  PREP_WINDOWS.map((w) => [w.key, w])
);

// ---- Products with BOM (Deli = flagship depth, Bakery = batch depth) ----
export const PRODUCTS: Product[] = [
  {
    id: 'deli-tender',
    department_id: 'deli',
    name: 'Chicken Tender Sub',
    unit_price: 6.99,
    unit_cost: 2.8,
    bom: [
      { ingredient_id: 'chicken_tenders', recipe_spec_qty: 0.3, spec_note: '5 oz fried tenders per sub', prep_action: 'fried' },
      { ingredient_id: 'sub_roll', recipe_spec_qty: 1, spec_note: '1 roll per sub', prep_action: 'staged' },
      { ingredient_id: 'lettuce', recipe_spec_qty: 0.05, spec_note: 'standard shred', prep_action: 'shredded' },
      { ingredient_id: 'tomato', recipe_spec_qty: 0.3, spec_note: '2 slices', prep_action: 'sliced' },
      { ingredient_id: 'condiments', recipe_spec_qty: 1, spec_note: 'standard portions', prep_action: 'portioned' },
    ],
    dayparts: [
      { windowKey: 'deli-lunch', forecasted_qty: 47, sold_qty: 56 },
      { windowKey: 'deli-afternoon', forecasted_qty: 12, sold_qty: 14 },
      { windowKey: 'deli-evening', forecasted_qty: 18, sold_qty: 0 },
    ],
  },
  {
    id: 'deli-italian',
    department_id: 'deli',
    name: 'Italian Sub',
    unit_price: 7.49,
    unit_cost: 3.1,
    bom: [
      { ingredient_id: 'italian_meats', recipe_spec_qty: 0.3, spec_note: '5 oz Italian meats per sub', prep_action: 'sliced' },
      { ingredient_id: 'provolone', recipe_spec_qty: 2, spec_note: '2 slices provolone', prep_action: 'sliced' },
      { ingredient_id: 'sub_roll', recipe_spec_qty: 1, spec_note: '1 roll per sub', prep_action: 'staged' },
      { ingredient_id: 'lettuce', recipe_spec_qty: 0.05, spec_note: 'standard shred', prep_action: 'shredded' },
      { ingredient_id: 'tomato', recipe_spec_qty: 0.5, spec_note: '3 slices', prep_action: 'sliced' },
      { ingredient_id: 'onion', recipe_spec_qty: 0.1, spec_note: 'thin slice', prep_action: 'sliced' },
      { ingredient_id: 'condiments', recipe_spec_qty: 1, spec_note: 'oil & vinegar', prep_action: 'portioned' },
    ],
    dayparts: [
      { windowKey: 'deli-lunch', forecasted_qty: 32, sold_qty: 31 },
      { windowKey: 'deli-afternoon', forecasted_qty: 10, sold_qty: 9 },
      { windowKey: 'deli-evening', forecasted_qty: 14, sold_qty: 0 },
    ],
  },
  {
    id: 'deli-turkey',
    department_id: 'deli',
    name: 'Turkey Sub',
    unit_price: 6.99,
    unit_cost: 2.7,
    bom: [
      { ingredient_id: 'turkey', recipe_spec_qty: 0.25, spec_note: '4 oz turkey per sub — standard portion', prep_action: 'sliced' },
      { ingredient_id: 'provolone', recipe_spec_qty: 2, spec_note: '2 slices provolone', prep_action: 'sliced' },
      { ingredient_id: 'sub_roll', recipe_spec_qty: 1, spec_note: '1 roll per sub', prep_action: 'staged' },
      { ingredient_id: 'lettuce', recipe_spec_qty: 0.05, spec_note: 'standard shred', prep_action: 'shredded' },
      { ingredient_id: 'tomato', recipe_spec_qty: 0.5, spec_note: '3 slices', prep_action: 'sliced' },
      { ingredient_id: 'condiments', recipe_spec_qty: 1, spec_note: 'standard portions', prep_action: 'portioned' },
    ],
    dayparts: [
      { windowKey: 'deli-lunch', forecasted_qty: 28, sold_qty: 20 },
      { windowKey: 'deli-afternoon', forecasted_qty: 8, sold_qty: 5 },
      { windowKey: 'deli-evening', forecasted_qty: 10, sold_qty: 0 },
    ],
  },
  {
    id: 'deli-ham',
    department_id: 'deli',
    name: 'Ham & Cheese Sub',
    unit_price: 6.49,
    unit_cost: 2.4,
    bom: [
      { ingredient_id: 'ham', recipe_spec_qty: 0.25, spec_note: '4 oz ham per sub', prep_action: 'sliced' },
      { ingredient_id: 'swiss', recipe_spec_qty: 2, spec_note: '2 slices swiss', prep_action: 'sliced' },
      { ingredient_id: 'sub_roll', recipe_spec_qty: 1, spec_note: '1 roll per sub', prep_action: 'staged' },
      { ingredient_id: 'lettuce', recipe_spec_qty: 0.05, spec_note: 'standard shred', prep_action: 'shredded' },
      { ingredient_id: 'tomato', recipe_spec_qty: 0.5, spec_note: '3 slices', prep_action: 'sliced' },
      { ingredient_id: 'condiments', recipe_spec_qty: 1, spec_note: 'standard portions', prep_action: 'portioned' },
    ],
    dayparts: [
      { windowKey: 'deli-lunch', forecasted_qty: 24, sold_qty: 23 },
      { windowKey: 'deli-afternoon', forecasted_qty: 7, sold_qty: 7 },
      { windowKey: 'deli-evening', forecasted_qty: 9, sold_qty: 0 },
    ],
  },
  {
    id: 'deli-veggie',
    department_id: 'deli',
    name: 'Veggie Sub',
    unit_price: 5.99,
    unit_cost: 1.9,
    bom: [
      { ingredient_id: 'provolone', recipe_spec_qty: 2, spec_note: '2 slices provolone', prep_action: 'sliced' },
      { ingredient_id: 'swiss', recipe_spec_qty: 1, spec_note: '1 slice swiss', prep_action: 'sliced' },
      { ingredient_id: 'sub_roll', recipe_spec_qty: 1, spec_note: '1 roll per sub', prep_action: 'staged' },
      { ingredient_id: 'lettuce', recipe_spec_qty: 0.1, spec_note: 'double shred', prep_action: 'shredded' },
      { ingredient_id: 'tomato', recipe_spec_qty: 1, spec_note: '5 slices', prep_action: 'sliced' },
      { ingredient_id: 'onion', recipe_spec_qty: 0.2, spec_note: 'thin slice', prep_action: 'sliced' },
      { ingredient_id: 'condiments', recipe_spec_qty: 1, spec_note: 'oil & vinegar', prep_action: 'portioned' },
    ],
    dayparts: [
      { windowKey: 'deli-lunch', forecasted_qty: 15, sold_qty: 13 },
      { windowKey: 'deli-afternoon', forecasted_qty: 5, sold_qty: 4 },
      { windowKey: 'deli-evening', forecasted_qty: 6, sold_qty: 0 },
    ],
  },
  // Bakery — batch explosion
  {
    id: 'bak-sourdough',
    department_id: 'bakery',
    name: 'Artisan Sourdough Loaf',
    unit_price: 4.99,
    unit_cost: 1.4,
    bom: [
      { ingredient_id: 'flour', recipe_spec_qty: 0.9, spec_note: '0.9 lb flour per loaf', prep_action: 'mixed' },
      { ingredient_id: 'butter', recipe_spec_qty: 0.03, spec_note: 'pan grease', prep_action: 'mixed' },
    ],
    dayparts: [
      { windowKey: 'bak-morning', forecasted_qty: 15, sold_qty: 12 },
      { windowKey: 'bak-midday', forecasted_qty: 6, sold_qty: 3 },
    ],
  },
  {
    id: 'bak-rolls',
    department_id: 'bakery',
    name: 'Dinner Rolls (dozen)',
    unit_price: 3.49,
    unit_cost: 0.9,
    bom: [
      { ingredient_id: 'flour', recipe_spec_qty: 1.1, spec_note: '1.1 lb flour per dozen', prep_action: 'mixed' },
      { ingredient_id: 'butter', recipe_spec_qty: 0.15, spec_note: 'enriched dough', prep_action: 'mixed' },
      { ingredient_id: 'eggs', recipe_spec_qty: 1, spec_note: '1 egg wash', prep_action: 'mixed' },
    ],
    dayparts: [
      { windowKey: 'bak-morning', forecasted_qty: 28, sold_qty: 25 },
      { windowKey: 'bak-midday', forecasted_qty: 12, sold_qty: 6 },
    ],
  },
  {
    id: 'bak-cookies',
    department_id: 'bakery',
    name: 'Choc Chip Cookies (dozen)',
    unit_price: 4.99,
    unit_cost: 1.6,
    bom: [
      { ingredient_id: 'flour', recipe_spec_qty: 0.4, spec_note: '0.4 lb flour per dozen', prep_action: 'mixed' },
      { ingredient_id: 'butter', recipe_spec_qty: 0.3, spec_note: '0.3 lb butter', prep_action: 'mixed' },
      { ingredient_id: 'sugar', recipe_spec_qty: 0.3, spec_note: '0.3 lb sugar', prep_action: 'mixed' },
      { ingredient_id: 'choc_chips', recipe_spec_qty: 0.35, spec_note: '0.35 lb chips', prep_action: 'mixed' },
      { ingredient_id: 'eggs', recipe_spec_qty: 1, spec_note: '1 egg', prep_action: 'mixed' },
    ],
    dayparts: [
      { windowKey: 'bak-morning', forecasted_qty: 5, sold_qty: 4 },
      { windowKey: 'bak-midday', forecasted_qty: 3, sold_qty: 1 },
    ],
  },
];
export const PRODUCT_BY_ID: Record<string, Product> = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));

// Attach supplier/brand to each product record (prep + markdown + shrink).
{
  const DEPT_SUPPLIER: Partial<Record<DepartmentId, string>> = { deli: 'delisupply', bakery: 'hearthstone' };
  for (const p of PRODUCTS) {
    p.supplier_id = DEPT_SUPPLIER[p.department_id];
    p.product_group = p.name;
    attachSupplier(p);
  }
}

// ---- Fresh department supplier catalog (meat / seafood / produce) ------
// Items carry supplier + a comparable product_group. Note the two competing
// "Shredded Lettuce" suppliers in produce and two salmon suppliers in seafood.
export interface FreshItem {
  name: string;
  unit_cost: number;
  supplier_id: string;
  product_group: string;
}
export const FRESH_ITEMS: Record<'meat' | 'seafood' | 'produce', FreshItem[]> = {
  meat: [
    { name: 'Ribeye Steak', unit_cost: 14.99, supplier_id: 'primecut', product_group: 'Ribeye' },
    { name: 'Ground Chuck', unit_cost: 5.49, supplier_id: 'ranchers', product_group: 'Ground beef' },
    { name: 'Pork Chops', unit_cost: 4.99, supplier_id: 'primecut', product_group: 'Pork chops' },
    { name: 'Chicken Breast', unit_cost: 3.99, supplier_id: 'ranchers', product_group: 'Chicken breast' },
  ],
  seafood: [
    { name: 'Atlantic Salmon', unit_cost: 11.99, supplier_id: 'oceanbest', product_group: 'Salmon' },
    { name: 'Atlantic Salmon', unit_cost: 11.49, supplier_id: 'gulfcatch', product_group: 'Salmon' },
    { name: 'Jumbo Shrimp', unit_cost: 12.99, supplier_id: 'oceanbest', product_group: 'Shrimp' },
    { name: 'Cod Fillet', unit_cost: 9.99, supplier_id: 'gulfcatch', product_group: 'Cod' },
  ],
  produce: [
    { name: 'Shredded Lettuce', unit_cost: 1.49, supplier_id: 'greenline', product_group: 'Shredded Lettuce' },
    { name: 'Shredded Lettuce', unit_cost: 1.39, supplier_id: 'freshco', product_group: 'Shredded Lettuce' },
    { name: 'Strawberries', unit_cost: 1.6, supplier_id: 'freshco', product_group: 'Strawberries' },
    { name: 'Bananas', unit_cost: 0.59, supplier_id: 'greenline', product_group: 'Bananas' },
    { name: 'Avocado', unit_cost: 0.9, supplier_id: 'freshco', product_group: 'Avocado' },
  ],
};

// ---- Center Store packaged goods (no prep/forecast cycle) --------------
// Ordered roughly by how often product gets pulled on an expiration walk:
// short-dated DSD bread & dairy pull constantly; health & beauty rarely.
export const CENTER_CATEGORIES = [
  'Bread',
  'Dairy',
  'Refrigerated',
  'Frozen',
  'Snacks',
  'Beverages',
  'Candy',
  'Canned goods',
  'Pet',
  'Health & Beauty',
] as const;
export const CENTER_PRODUCTS: CenterProduct[] = [
  // Bread — vendor/DSD bread lives in center store aisles, pulled the most
  { id: 'cs-wheat', name: 'Wheat Sandwich Bread', unit_cost: 2.49, pull_category: 'Bread', supplier_id: 'sunrise', product_group: 'Sandwich Bread', pull_weight: 10 },
  { id: 'cs-white', name: 'White Sandwich Bread', unit_cost: 2.29, pull_category: 'Bread', supplier_id: 'goldenloaf', product_group: 'Sandwich Bread', pull_weight: 9 },
  { id: 'cs-bagels', name: 'Bagels (6 ct)', unit_cost: 3.49, pull_category: 'Bread', supplier_id: 'sunrise', product_group: 'Bagels', pull_weight: 7 },
  { id: 'cs-buns', name: 'Hamburger Buns', unit_cost: 1.99, pull_category: 'Bread', supplier_id: 'goldenloaf', product_group: 'Buns', pull_weight: 6 },
  { id: 'cs-tortilla', name: 'Flour Tortillas', unit_cost: 2.79, pull_category: 'Bread', supplier_id: 'sunrise', product_group: 'Tortillas', pull_weight: 5 },
  // Dairy / anything with milk — short code dates, pulled often
  { id: 'cs-milk', name: 'Whole Milk (gal)', unit_cost: 3.49, pull_category: 'Dairy', supplier_id: 'dairyvalley', product_group: 'Milk', pull_weight: 9 },
  { id: 'cs-2milk', name: '2% Milk (gal)', unit_cost: 3.49, pull_category: 'Dairy', supplier_id: 'dairyvalley', product_group: 'Milk', pull_weight: 8 },
  { id: 'cs-yogurt', name: 'Greek Yogurt', unit_cost: 1.29, pull_category: 'Dairy', supplier_id: 'dairyvalley', product_group: 'Yogurt', pull_weight: 7 },
  { id: 'cs-creamer', name: 'Coffee Creamer', unit_cost: 2.99, pull_category: 'Dairy', supplier_id: 'dairyvalley', product_group: 'Creamer', pull_weight: 6 },
  { id: 'cs-cheese', name: 'Shredded Cheese', unit_cost: 3.19, pull_category: 'Dairy', supplier_id: 'dairyvalley', product_group: 'Cheese', pull_weight: 5 },
  // Refrigerated packaged — short-dated grab items, pull often
  { id: 'cs-hummus', name: 'Hummus', unit_cost: 3.49, pull_category: 'Refrigerated', supplier_id: 'delifresh', product_group: 'Hummus', pull_weight: 4 },
  { id: 'cs-lunchkit', name: 'Packaged Lunch Kits', unit_cost: 2.99, pull_category: 'Refrigerated', supplier_id: 'delifresh', product_group: 'Lunch Kits', pull_weight: 3.5 },
  { id: 'cs-dips', name: 'Dips & Salsa', unit_cost: 3.19, pull_category: 'Refrigerated', supplier_id: 'delifresh', product_group: 'Dips', pull_weight: 2.5 },
  // Frozen — moderate (date-coded freezer product)
  { id: 'cs-icecream', name: 'Ice Cream', unit_cost: 4.49, pull_category: 'Frozen', supplier_id: 'frostline', product_group: 'Ice Cream', pull_weight: 3 },
  { id: 'cs-fzmeal', name: 'Frozen Meals', unit_cost: 3.29, pull_category: 'Frozen', supplier_id: 'frostline', product_group: 'Frozen Meals', pull_weight: 2.5 },
  { id: 'cs-fzpizza', name: 'Frozen Pizza', unit_cost: 5.99, pull_category: 'Frozen', supplier_id: 'frostline', product_group: 'Frozen Pizza', pull_weight: 2 },
  // Snacks — moderate
  { id: 'cs-chips', name: 'Potato Chips', unit_cost: 2.49, pull_category: 'Snacks', supplier_id: 'snacknation', product_group: 'Potato Chips', pull_weight: 3 },
  { id: 'cs-granola', name: 'Granola Bars', unit_cost: 3.29, pull_category: 'Snacks', supplier_id: 'snacknation', product_group: 'Granola Bars', pull_weight: 2.5 },
  // Beverages — moderate
  { id: 'cs-juice', name: 'Bottled Juice', unit_cost: 2.79, pull_category: 'Beverages', supplier_id: 'beverageco', product_group: 'Bottled Juice', pull_weight: 3 },
  { id: 'cs-sports', name: 'Sports Drink', unit_cost: 1.99, pull_category: 'Beverages', supplier_id: 'beverageco', product_group: 'Sports Drink', pull_weight: 2 },
  // Candy — seasonal/date-coded, light
  { id: 'cs-choc', name: 'Chocolate Bars', unit_cost: 1.49, pull_category: 'Candy', supplier_id: 'sweettooth', product_group: 'Chocolate', pull_weight: 1.5 },
  { id: 'cs-seasonal', name: 'Seasonal Candy', unit_cost: 3.99, pull_category: 'Candy', supplier_id: 'sweettooth', product_group: 'Seasonal Candy', pull_weight: 1 },
  // Canned goods — long shelf life, pulled infrequently
  { id: 'cs-soup', name: 'Canned Soup', unit_cost: 1.29, pull_category: 'Canned goods', supplier_id: 'pantrypro', product_group: 'Canned Soup', pull_weight: 1 },
  { id: 'cs-sauce', name: 'Pasta Sauce', unit_cost: 1.89, pull_category: 'Canned goods', supplier_id: 'pantrypro', product_group: 'Pasta Sauce', pull_weight: 0.8 },
  { id: 'cs-beans', name: 'Canned Beans', unit_cost: 0.99, pull_category: 'Canned goods', supplier_id: 'pantrypro', product_group: 'Canned Beans', pull_weight: 0.8 },
  // Pet — occasional (wet food date codes)
  { id: 'cs-dogfood', name: 'Wet Dog Food', unit_cost: 1.29, pull_category: 'Pet', supplier_id: 'pawpantry', product_group: 'Dog Food', pull_weight: 1 },
  { id: 'cs-catfood', name: 'Cat Food Pouches', unit_cost: 0.99, pull_category: 'Pet', supplier_id: 'pawpantry', product_group: 'Cat Food', pull_weight: 0.8 },
  // Health & Beauty — very long shelf life, rarely pulled (lowest)
  { id: 'cs-shampoo', name: 'Shampoo', unit_cost: 4.99, pull_category: 'Health & Beauty', supplier_id: 'wellbeing', product_group: 'Shampoo', pull_weight: 0.3 },
  { id: 'cs-vitamins', name: 'Multivitamins', unit_cost: 8.99, pull_category: 'Health & Beauty', supplier_id: 'wellbeing', product_group: 'Vitamins', pull_weight: 0.3 },
].map(attachSupplier);
export const CENTER_PRODUCT_BY_ID: Record<string, CenterProduct> = Object.fromEntries(CENTER_PRODUCTS.map((p) => [p.id, p]));

// ---- Cut / replenishment schedules (meat / seafood / produce) ----------
export interface ScheduleTask {
  id: string;
  department_id: 'meat' | 'seafood' | 'produce';
  label: string;
  detail: string;
  readyByHour: number;
}
export const SCHEDULES: ScheduleTask[] = [
  { id: 'm1', department_id: 'meat', label: 'Ribeye — portion 42 lb to 12 oz steaks', detail: 'Target yield ≥ 92% · flag if trending below', readyByHour: 6.5 },
  { id: 'm2', department_id: 'meat', label: 'Ground chuck — grind 60 lb', detail: 'Continuous replenish through lunch', readyByHour: 8 },
  { id: 'm3', department_id: 'meat', label: 'Chicken breast — tray 50 lb case-ready', detail: 'Stage for midday rush', readyByHour: 10 },
  { id: 's1', department_id: 'seafood', label: 'Atlantic salmon — portion 30 lb fillets', detail: 'Target yield ≥ 90%', readyByHour: 7 },
  { id: 's2', department_id: 'seafood', label: 'Jumbo shrimp — stage 20 lb case', detail: 'Case-ready for open', readyByHour: 7 },
  { id: 'p1', department_id: 'produce', label: 'Cut fruit bowls — 40 units', detail: 'FIFO ripest melon first', readyByHour: 8 },
  { id: 'p2', department_id: 'produce', label: 'Salad kits — 25 units', detail: 'Shred romaine, portion toppings', readyByHour: 9 },
  { id: 'p3', department_id: 'produce', label: 'Berry display replenish', detail: 'Cull & front-face; pull soft pints', readyByHour: 14 },
];

// ---- Yield tracking ----------------------------------------------------
export const YIELD_TRACKS: YieldTrack[] = [
  { department_id: 'meat', item: 'Ribeye', target_pct: 0.92, actual_pct: 0.87, processed_lb: 42, unit_cost: 14.99 },
  { department_id: 'seafood', item: 'Atlantic salmon', target_pct: 0.9, actual_pct: 0.91, processed_lb: 30, unit_cost: 11.99 },
];

// ---- Markdown items (live, store-1288) ---------------------------------
// Discount-tier velocities are NOT hardcoded here — they are derived from the
// configurable Markdown Settings (hours-to-sell-through ÷ reference_qty).
export const MARKDOWN_ITEMS: MarkdownItem[] = [
  { id: 'md-deli-tender', store_id: PRIMARY_STORE, department_id: 'deli', name: 'Chicken Tender Sub (grab & go)', product_id: 'deli-tender', unit_price: 6.99, unit_cost: 2.8, qty_remaining: 5, close_hour: 20, shelf_life_cutoff_hour: 20, full_price_velocity: 1.1, reference_qty: 5 },
  { id: 'md-deli-italian', store_id: PRIMARY_STORE, department_id: 'deli', name: 'Italian Sub (grab & go)', product_id: 'deli-italian', unit_price: 7.49, unit_cost: 3.1, qty_remaining: 8, close_hour: 20, shelf_life_cutoff_hour: 20, full_price_velocity: 1.3, reference_qty: 8 },
  { id: 'md-deli-turkey', store_id: PRIMARY_STORE, department_id: 'deli', name: 'Sliced turkey (deli case · sell-by today)', unit_price: 8.99, unit_cost: 4.5, qty_remaining: 4, close_hour: 20, shelf_life_cutoff_hour: 19, full_price_velocity: 0.8, reference_qty: 4 },
  { id: 'md-bak-sourdough', store_id: PRIMARY_STORE, department_id: 'bakery', name: 'Artisan sourdough (day-old)', product_id: 'bak-sourdough', unit_price: 4.99, unit_cost: 1.4, qty_remaining: 11, close_hour: 20, shelf_life_cutoff_hour: 20, full_price_velocity: 0.9, reference_qty: 11, note: 'History: 25% off clears ~60% of units by close — 35% clears ~90%.' },
  { id: 'md-meat-ribeye', store_id: PRIMARY_STORE, department_id: 'meat', name: 'Ribeye steak (sell-by today)', unit_price: 15.99, unit_cost: 9.5, qty_remaining: 6, close_hour: 20, shelf_life_cutoff_hour: 20, full_price_velocity: 0.7, reference_qty: 6 },
  { id: 'md-sea-salmon', store_id: PRIMARY_STORE, department_id: 'seafood', name: 'Atlantic salmon (sell-by 6:00 PM)', unit_price: 12.99, unit_cost: 7.5, qty_remaining: 5, close_hour: 20, shelf_life_cutoff_hour: 18, full_price_velocity: 0.9, reference_qty: 5 },
  { id: 'md-prod-straw', store_id: PRIMARY_STORE, department_id: 'produce', name: 'Strawberries 1 lb (ripeness)', unit_price: 3.99, unit_cost: 1.6, qty_remaining: 14, close_hour: 20, shelf_life_cutoff_hour: 20, full_price_velocity: 1.4, reference_qty: 14 },
];

// Department-level default markdown tiers (hours-to-sell-through a typical lot).
const DEPT_DEFAULT_TIERS: Record<string, { markdown_pct: number; assumed_hours_to_sell: number }[]> = {
  deli: [
    { markdown_pct: 20, assumed_hours_to_sell: 4 },
    { markdown_pct: 30, assumed_hours_to_sell: 2.5 },
    { markdown_pct: 50, assumed_hours_to_sell: 1 },
  ],
  bakery: [
    { markdown_pct: 25, assumed_hours_to_sell: 3 },
    { markdown_pct: 35, assumed_hours_to_sell: 2 },
    { markdown_pct: 50, assumed_hours_to_sell: 1 },
  ],
  meat: [
    { markdown_pct: 20, assumed_hours_to_sell: 5 },
    { markdown_pct: 30, assumed_hours_to_sell: 3 },
    { markdown_pct: 50, assumed_hours_to_sell: 1.5 },
  ],
  seafood: [
    { markdown_pct: 20, assumed_hours_to_sell: 3.5 },
    { markdown_pct: 30, assumed_hours_to_sell: 2.5 },
    { markdown_pct: 50, assumed_hours_to_sell: 1.2 },
  ],
  produce: [
    { markdown_pct: 20, assumed_hours_to_sell: 3 },
    { markdown_pct: 30, assumed_hours_to_sell: 2 },
    { markdown_pct: 50, assumed_hours_to_sell: 1 },
  ],
};

// Item-level overrides seeded for a few Deli items + a Bakery day-old tie-in,
// to demonstrate items that behave differently from the department default.
const ITEM_OVERRIDE_SEED: Record<string, { markdown_pct: number; assumed_hours_to_sell: number }[]> = {
  // Tender subs move fast even at a small discount → tighter curve.
  'md-deli-tender': [
    { markdown_pct: 20, assumed_hours_to_sell: 2.5 },
    { markdown_pct: 30, assumed_hours_to_sell: 1.5 },
    { markdown_pct: 50, assumed_hours_to_sell: 0.8 },
  ],
  'md-deli-italian': [
    { markdown_pct: 20, assumed_hours_to_sell: 3 },
    { markdown_pct: 30, assumed_hours_to_sell: 2 },
    { markdown_pct: 50, assumed_hours_to_sell: 1 },
  ],
  // Day-old sourdough is stickier than the bakery default — needs deeper cut.
  'md-bak-sourdough': [
    { markdown_pct: 25, assumed_hours_to_sell: 3.5 },
    { markdown_pct: 35, assumed_hours_to_sell: 2.2 },
    { markdown_pct: 50, assumed_hours_to_sell: 1.2 },
  ],
};

// Seeded observed outcomes (what the app has "learned" from past markdowns),
// used to surface recalibration suggestions in Markdown Settings.
export const MARKDOWN_OUTCOMES: MarkdownOutcome[] = [
  { item_id: 'md-deli-tender', markdown_pct: 20, observed_avg_hours: 1.8, count: 5 },
  { item_id: 'md-deli-italian', markdown_pct: 30, observed_avg_hours: 1.6, count: 4 },
  { item_id: 'md-bak-sourdough', markdown_pct: 25, observed_avg_hours: 2.6, count: 6 },
];

export function initialMarkdownConfig(): MarkdownConfigState {
  const ts = new Date().toISOString();
  const departmentDefaults = Object.fromEntries(
    DEPARTMENTS.map((d) => [
      d.id,
      (DEPT_DEFAULT_TIERS[d.id] ?? []).map((t) => ({ ...t, last_updated: ts })),
    ])
  ) as MarkdownConfigState['departmentDefaults'];

  const itemOverrides: MarkdownConfigState['itemOverrides'] = {};
  for (const [itemId, tiers] of Object.entries(ITEM_OVERRIDE_SEED)) {
    itemOverrides[itemId] = { useDefault: false, tiers: tiers.map((t) => ({ ...t, last_updated: ts })) };
  }
  return { departmentDefaults, itemOverrides };
}

// ---- Seeded shrink history (for rollup + ShrinkChat grounding) ---------
function makeRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T>(rng: () => number, arr: T[]) => arr[Math.floor(rng() * arr.length)];
const between = (rng: () => number, lo: number, hi: number) => lo + rng() * (hi - lo);
// Frequency-weighted pick (short-dated items get pulled far more often).
function weightedPick<T extends { pull_weight: number }>(rng: () => number, arr: T[]): T {
  const total = arr.reduce((s, i) => s + i.pull_weight, 0);
  let r = rng() * total;
  for (const i of arr) {
    r -= i.pull_weight;
    if (r <= 0) return i;
  }
  return arr[arr.length - 1];
}

const HISTORY_DAYS = 56; // ~8 weeks — covers the 6-week trend + month-over-month

// One department lead per department (for categorization-engagement metrics).
export const DEPT_LEADS: Record<DepartmentId, string> = {
  deli: 'Maria R.',
  bakery: 'James T.',
  meat: 'Carlos M.',
  produce: 'Aisha K.',
  seafood: 'Devin P.',
  center: 'Nadia S.',
};

// Build a calculated shrink ledger event. Shrink is derived from the feeds:
// received/produced − sold − on_hand. reason_code is OPTIONAL context.
interface EventSeed {
  store_id: string;
  department_id: DepartmentId;
  item_name: string;
  product_id?: string;
  shrink: number;
  unit_cost: number;
  category: string | null;
  notes?: string | null;
  ts: string;
  production?: boolean;
  supplier_id?: string;
  product_group?: string;
  // Center-store expiration pull (logged, not calculated)
  logged?: boolean;
  pull_location?: PullLocation;
  pull_category?: string;
  logged_by?: string;
}
function makeEvent(id: string, s: EventSeed, rng: () => number): ShrinkEntry {
  const logged = !!s.logged;
  const sold = logged ? 0 : Math.round(between(rng, 6, 40));
  const on_hand = logged ? 0 : Math.round(between(rng, 0, 5));
  const input = logged ? 0 : sold + on_hand + s.shrink; // received or produced
  const sup = s.supplier_id ? SUPPLIER_BY_ID[s.supplier_id] : undefined;
  return {
    id,
    store_id: s.store_id,
    department_id: s.department_id,
    item_name: s.item_name,
    product_id: s.product_id,
    supplier_id: s.supplier_id,
    supplier_name: sup?.name,
    brand_name: sup?.brand,
    product_group: s.product_group,
    detection: logged ? 'logged' : 'calculated',
    pull_location: s.pull_location,
    pull_category: s.pull_category,
    logged_by: s.logged_by,
    received_qty: input,
    produced_qty: s.production ? input : undefined,
    sold_qty: sold,
    on_hand_qty: on_hand,
    calculated_shrink_qty: s.shrink,
    unit_cost: s.unit_cost,
    calculated_shrink_value: Math.round(s.shrink * s.unit_cost * 100) / 100,
    shrink_qty: s.shrink,
    shrink_category: s.category,
    reason_code: s.category,
    notes: s.notes ?? null,
    timestamp: s.ts,
  };
}

export function seedShrinkEntries(): ShrinkEntry[] {
  const entries: ShrinkEntry[] = [];
  let seq = 0;
  const id = () => `sk-${(seq++).toString(36).padStart(5, '0')}`;
  const PRODUCTION_DEPTS = new Set<DepartmentId>(['deli', 'bakery']);

  for (const store of STORES) {
    const rng = makeRng(hash(store.id));
    const scale = store.id === 'store-0642' ? 1.15 : store.id === 'store-1455' ? 0.85 : 1;

    for (let offset = HISTORY_DAYS - 1; offset >= 0; offset--) {
      const day = new Date();
      day.setDate(day.getDate() - offset);
      const dow = day.getDay();
      const isToday = offset === 0;

      for (const dept of DEPARTMENTS) {
        const n = 1 + Math.floor(rng() * 3);
        for (let e = 0; e < n; e++) {
          const prod = pickFreshItem(rng, dept.id);
          const ts = new Date(day);
          ts.setHours(8 + Math.floor(rng() * 11), Math.floor(rng() * 60), 0, 0);
          // Today's detected shrink lands uncategorized in the Needs Review
          // queue; historical shrink was mostly reviewed/categorized by leads.
          const categorizeChance = isToday ? 0.25 : 0.78;
          const categorized = rng() < categorizeChance;
          const category = categorized ? pick(rng, dept.categories).code : null;
          entries.push(
            makeEvent(
              id(),
              {
                store_id: store.id,
                department_id: dept.id,
                item_name: prod.name,
                product_id: prod.productId,
                supplier_id: prod.supplier_id,
                product_group: prod.product_group,
                shrink: Math.max(1, Math.round(between(rng, 1, 6) * scale)),
                unit_cost: prod.cost,
                category,
                notes: categorized && rng() > 0.8 ? 'Reviewed by lead' : null,
                ts: ts.toISOString(),
                production: PRODUCTION_DEPTS.has(dept.id),
              },
              rng
            )
          );
        }

        // Pattern: GreenLine shredded lettuce has shrunk well above the produce
        // average for the last ~3 weeks (supplier-quality story for Feature 6).
        if (dept.id === 'produce' && offset <= 20) {
          const ts = new Date(day);
          ts.setHours(9 + Math.floor(rng() * 8), Math.floor(rng() * 60), 0, 0);
          entries.push(
            makeEvent(
              id(),
              {
                store_id: store.id,
                department_id: 'produce',
                item_name: 'Shredded Lettuce',
                supplier_id: 'greenline',
                product_group: 'Shredded Lettuce',
                shrink: Math.round(between(rng, 6, 11) * scale),
                unit_cost: 1.49,
                category: offset === 0 ? null : 'spoilage_wilt',
                notes: 'Wilt/brown edges on arrival — short shelf life',
                ts: ts.toISOString(),
              },
              rng
            )
          );
          // FreshCo's competing lettuce stays low — the sourcing contrast.
          if (rng() > 0.5) {
            const ts2 = new Date(day);
            ts2.setHours(9 + Math.floor(rng() * 8), Math.floor(rng() * 60), 0, 0);
            entries.push(
              makeEvent(
                id(),
                {
                  store_id: store.id,
                  department_id: 'produce',
                  item_name: 'Shredded Lettuce',
                  supplier_id: 'freshco',
                  product_group: 'Shredded Lettuce',
                  shrink: Math.round(between(rng, 1, 3)),
                  unit_cost: 1.39,
                  category: 'spoilage_wilt',
                  ts: ts2.toISOString(),
                },
                rng
              )
            );
          }
        }

        // Pattern: Bakery over-produces on Sundays → recurring waste (categorized).
        if (dept.id === 'bakery' && dow === 0) {
          const ts = new Date(day);
          ts.setHours(19, 30, 0, 0);
          entries.push(
            makeEvent(
              id(),
              {
                store_id: store.id,
                department_id: 'bakery',
                item_name: 'Dinner Rolls (dozen)',
                product_id: 'bak-rolls',
                supplier_id: 'hearthstone',
                product_group: 'Dinner Rolls (dozen)',
                shrink: Math.round(between(rng, 8, 14) * scale),
                unit_cost: 0.9,
                category: 'overproduction',
                notes: 'Sunday bake ran well above actual demand',
                ts: ts.toISOString(),
                production: true,
              },
              rng
            )
          );
        }

        // Pattern (this week, primary store): deli prepped-but-unsold waste.
        if (dept.id === 'deli' && store.id === PRIMARY_STORE && (offset === 1 || offset === 2)) {
          const ts = new Date(day);
          ts.setHours(20, 10, 0, 0);
          entries.push(
            makeEvent(
              id(),
              {
                store_id: store.id,
                department_id: 'deli',
                item_name: 'Turkey Sub (grab & go)',
                product_id: 'deli-turkey',
                supplier_id: 'delisupply',
                product_group: 'Turkey Sub',
                shrink: Math.round(between(rng, 10, 16)),
                unit_cost: 2.7,
                category: 'prepped_unsold',
                notes: 'Close-of-day sub builds unsold — turkey ran below plan',
                ts: ts.toISOString(),
                production: true,
              },
              rng
            )
          );
        }
      }

      // ---- Center Store expiration-walk pulls (logged, not calculated) ----
      const ASSOCIATES = ['A. Reyes', 'T. Nguyen', 'M. Patel', 'S. Cole'];
      const nPulls = 3 + Math.floor(rng() * 4);
      for (let p = 0; p < nPulls; p++) {
        const item = weightedPick(rng, CENTER_PRODUCTS); // short-dated bread/dairy dominate
        const cat = item.pull_category;
        const highTurn = cat === 'Bread' || cat === 'Dairy';
        const chilled = cat === 'Dairy' || cat === 'Beverages' || cat === 'Frozen' || cat === 'Refrigerated';
        const ts = new Date(day);
        ts.setHours(8 + Math.floor(rng() * 11), Math.floor(rng() * 60), 0, 0);
        const qty = cat === 'Health & Beauty' ? 1 : highTurn ? Math.round(between(rng, 2, 6) * scale) : Math.round(between(rng, 1, 3) * scale);
        const loc: PullLocation = chilled ? 'cooler' : rng() > 0.75 ? 'backroom' : 'shelf';
        entries.push(
          makeEvent(
            id(),
            {
              store_id: store.id,
              department_id: 'center',
              item_name: item.name,
              supplier_id: item.supplier_id,
              product_group: item.product_group,
              shrink: Math.max(1, qty),
              unit_cost: item.unit_cost,
              category: 'expiration',
              logged: true,
              pull_location: loc,
              pull_category: cat,
              logged_by: pick(rng, ASSOCIATES),
              notes: isToday && rng() > 0.6 ? (highTurn ? 'Past code date on the DSD rack' : chilled ? 'Past date in the cooler' : 'End-cap display, past date') : null,
              ts: ts.toISOString(),
            },
            rng
          )
        );
      }
    }
  }
  return entries;
}

function pickFreshItem(
  rng: () => number,
  deptId: string
): { name: string; cost: number; productId?: string; supplier_id?: string; product_group?: string } {
  const prods = PRODUCTS.filter((p) => p.department_id === deptId);
  if (prods.length) {
    const p = pick(rng, prods);
    return { name: p.name, cost: p.unit_cost, productId: p.id, supplier_id: p.supplier_id, product_group: p.product_group };
  }
  const list = FRESH_ITEMS[deptId as 'meat' | 'seafood' | 'produce'];
  if (list?.length) {
    const it = pick(rng, list);
    return { name: it.name, cost: it.unit_cost, supplier_id: it.supplier_id, product_group: it.product_group };
  }
  return { name: 'Item', cost: 2 };
}

// ---- Seeded markdown-event history (powers Markdown Trends) ------------
// Recurring markdown offenders. `chronic` items get marked down most days —
// a standing problem the business should address (par levels / sourcing).
interface MarkdownProne {
  department_id: DepartmentId;
  name: string;
  product_id?: string;
  supplier_id: string;
  product_group: string;
  unit_cost: number;
  pct: number;
  reason: string;
  freq: number; // daily probability of a markdown
}
const MARKDOWN_PRONE: MarkdownProne[] = [
  // Chronic — marked down almost every week (standing problems)
  { department_id: 'bakery', name: 'Artisan Sourdough', product_id: 'bak-sourdough', supplier_id: 'hearthstone', product_group: 'Artisan Sourdough', unit_cost: 1.4, pct: 30, reason: 'day-old', freq: 0.9 },
  { department_id: 'produce', name: 'Shredded Lettuce', supplier_id: 'greenline', product_group: 'Shredded Lettuce', unit_cost: 1.49, pct: 30, reason: 'ripeness', freq: 0.82 },
  { department_id: 'deli', name: 'Italian Sub (grab & go)', product_id: 'deli-italian', supplier_id: 'delisupply', product_group: 'Italian Sub', unit_cost: 3.1, pct: 25, reason: 'close-of-day', freq: 0.75 },
  { department_id: 'deli', name: 'Chicken Tender Sub (grab & go)', product_id: 'deli-tender', supplier_id: 'delisupply', product_group: 'Chicken Tender Sub', unit_cost: 2.8, pct: 25, reason: 'close-of-day', freq: 0.45 },
  // Intermittent — recur some weeks, not chronic
  { department_id: 'bakery', name: 'Dinner Rolls (dozen)', product_id: 'bak-rolls', supplier_id: 'hearthstone', product_group: 'Dinner Rolls', unit_cost: 0.9, pct: 35, reason: 'day-old', freq: 0.22 },
  { department_id: 'produce', name: 'Strawberries', supplier_id: 'freshco', product_group: 'Strawberries', unit_cost: 1.6, pct: 30, reason: 'ripeness', freq: 0.22 },
  { department_id: 'seafood', name: 'Atlantic Salmon', supplier_id: 'oceanbest', product_group: 'Salmon', unit_cost: 11.99, pct: 30, reason: 'sell-by', freq: 0.14 },
  { department_id: 'meat', name: 'Ribeye Steak', supplier_id: 'primecut', product_group: 'Ribeye', unit_cost: 9.5, pct: 30, reason: 'sell-by', freq: 0.12 },
];

export function seedMarkdownEvents(): MarkdownEvent[] {
  const events: MarkdownEvent[] = [];
  let seq = 0;
  const id = () => `md-${(seq++).toString(36).padStart(5, '0')}`;
  for (const store of STORES) {
    const rng = makeRng(hash(store.id) ^ 0x9e3779b9);
    const scale = store.id === 'store-0642' ? 1.15 : store.id === 'store-1455' ? 0.85 : 1;
    for (let offset = HISTORY_DAYS - 1; offset >= 0; offset--) {
      const day = new Date();
      day.setDate(day.getDate() - offset);
      for (const m of MARKDOWN_PRONE) {
        if (rng() > m.freq) continue;
        const ts = new Date(day);
        ts.setHours(16 + Math.floor(rng() * 4), Math.floor(rng() * 60), 0, 0);
        const qty = Math.max(1, Math.round(between(rng, 2, m.department_id === 'bakery' ? 10 : 7) * scale));
        const sup = SUPPLIER_BY_ID[m.supplier_id];
        events.push({
          id: id(),
          store_id: store.id,
          department_id: m.department_id,
          item_name: m.name,
          product_id: m.product_id,
          supplier_id: m.supplier_id,
          supplier_name: sup?.name,
          brand_name: sup?.brand,
          product_group: m.product_group,
          markdown_pct: m.pct,
          qty,
          unit_cost: m.unit_cost,
          cost_value: Math.round(qty * m.unit_cost * 100) / 100,
          reason: m.reason,
          timestamp: ts.toISOString(),
        });
      }
    }
  }
  return events;
}

// Item choices for the fresh shrink-logging form, per department.
export interface LogItem {
  name: string;
  unit_cost: number;
  product_id?: string;
}
export function itemOptions(deptId: string): LogItem[] {
  const prods = PRODUCTS.filter((p) => p.department_id === deptId).map((p) => ({
    name: p.name,
    unit_cost: p.unit_cost,
    product_id: p.id,
  }));
  const fresh = (FRESH_ITEMS[deptId as 'meat' | 'seafood' | 'produce'] ?? []).map((i) => ({
    name: `${i.name} · ${SUPPLIER_BY_ID[i.supplier_id]?.brand ?? ''}`.trim(),
    unit_cost: i.unit_cost,
  }));
  return [...prods, ...fresh];
}

// Center Store item search list for the expiration-walk logging flow.
export function centerItemOptions(): CenterProduct[] {
  return CENTER_PRODUCTS;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export { DEPT_BY_ID };
