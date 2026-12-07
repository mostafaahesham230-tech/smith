/* The Smith POS - seed data.
   Menu names and prices come from the cafe's published menu (Instagram / digital menu).
   23 items of roughly 170 are transcribed here; the rest are added from the admin menu editor. */
window.SMITH_SEED = {
  cats: [
    { id: 'breakfast', ar: 'إفطار', en: 'BREAKFAST' },
    { id: 'starters', ar: 'مقبلات', en: 'STARTERS' },
    { id: 'soup', ar: 'شوربة', en: 'SOUP' },
    { id: 'burger', ar: 'سماش برجر', en: 'SMASH BURGER' },
    { id: 'sand', ar: 'ساندوتشات', en: 'SANDWICHES' },
    { id: 'pasta', ar: 'مكرونة', en: 'PASTA' },
    { id: 'mains', ar: 'أطباق رئيسية', en: 'MAINS' },
    { id: 'drinks', ar: 'ميلك شيك وفرابيه', en: 'SHAKES' }
  ],
  items: [
    { id: 'b1', cat: 'breakfast', ar: 'ذا سميث بريكفاست', en: 'The Smith Breakfast', price: 200, desc: 'طبق فطار كامل على طريقة المكان.', opts: [] },
    { id: 'b2', cat: 'breakfast', ar: 'بان كيك', en: 'Pancakes', price: 120, desc: '', opts: [] },
    { id: 'b3', cat: 'breakfast', ar: 'أومليت مشروم وجبنة', en: 'Mushroom & cheese omelette', price: 120, desc: '', opts: [] },
    { id: 's1', cat: 'starters', ar: 'بطاطس تشيلي', en: 'Chili fries', price: 150, desc: 'بطاطس مقلية، جبنة، لحم مفروم، طماطم، بصل.', opts: [] },
    { id: 's2', cat: 'starters', ar: 'أجنحة بافلو مخلية', en: 'Boneless buffalo wings', price: 140, desc: '', opts: [] },
    { id: 's3', cat: 'starters', ar: 'دجاج كاساديا', en: 'Chicken quesadilla', price: 110, desc: '', opts: [] },
    { id: 'p1', cat: 'soup', ar: 'شوربة بصل', en: 'Onion soup', price: 80, desc: '', opts: [] },
    { id: 'p2', cat: 'soup', ar: 'شوربة دجاج بالكريمة', en: 'Cream of chicken soup', price: 90, desc: '', opts: [] },
    { id: 'p3', cat: 'soup', ar: 'شوربة جمبري', en: 'Shrimp soup', price: 120, desc: '', opts: [] },
    { id: 'g1', cat: 'burger', ar: 'كلاسيك سماش برجر', en: 'Classic smash burger', price: 80, from: true, desc: 'كاتشب، مسطردة، بصل أحمر، مخلل.', opts: [] },
    { id: 'g2', cat: 'burger', ar: 'مشروم سماش برجر', en: 'Mushroom smash burger', price: 90, from: true, desc: 'صوص برجر، خس، بصل، مخلل.', opts: [] },
    { id: 'w1', cat: 'sand', ar: 'كلوب ساندوتش', en: 'Club sandwich', price: 180, desc: '', opts: [] },
    { id: 'w2', cat: 'sand', ar: 'ساندوتش جمبري مقلي مع تارتار', en: 'Fried shrimp sandwich', price: 190, desc: '', opts: [] },
    { id: 'w3', cat: 'sand', ar: 'شريحة لحم بالجبنة فيلي', en: 'Cheese steak', price: 220, desc: '', opts: [] },
    { id: 'r1', cat: 'pasta', ar: 'اسباجيتي بولونيز', en: 'Spaghetti bolognese', price: 150, desc: 'صوص بولونيز، طماطم، بارميزان.', opts: [] },
    { id: 'r2', cat: 'pasta', ar: 'مكرونة بالسلمون المدخن', en: 'Smoked salmon pasta', price: 260, desc: 'بينا، صوص كريمة، سلمون مدخن، بارميزان.', opts: [] },
    { id: 'm1', cat: 'mains', ar: 'دجاج كوردن بلو', en: 'Chicken cordon bleu', price: 290, desc: '', opts: [] },
    { id: 'm2', cat: 'mains', ar: 'بيف فيليه ستيك', en: 'Beef fillet steak', price: 370, desc: '', opts: [] },
    { id: 'm3', cat: 'mains', ar: 'فاهيتا لحم', en: 'Beef fajita', price: 370, desc: '', opts: [] },
    { id: 'd1', cat: 'drinks', ar: 'ميلك شيك فانيليا', en: 'Vanilla milkshake', price: 99, desc: '', opts: [] },
    { id: 'd2', cat: 'drinks', ar: 'ميلك شيك لوتس', en: 'Lotus milkshake', price: 120, desc: '', opts: [] },
    { id: 'd3', cat: 'drinks', ar: 'فرابتشينو كراميل', en: 'Caramel frappe', price: 99, desc: '', opts: [] },
    { id: 'd4', cat: 'drinks', ar: 'بوجو فراولة', en: 'Strawberry bogo', price: 90, desc: '', opts: [] }
  ],
  tables: [
    { n: 1, x: 50, y: 70, r: 18, zone: 'صالة', seats: 2 },
    { n: 2, x: 110, y: 70, r: 18, zone: 'صالة', seats: 2 },
    { n: 3, x: 170, y: 70, r: 18, zone: 'صالة', seats: 2 },
    { n: 4, x: 230, y: 70, r: 18, zone: 'صالة', seats: 2 },
    { n: 5, x: 50, y: 130, r: 18, zone: 'صالة', seats: 4 },
    { n: 6, x: 110, y: 130, r: 18, zone: 'صالة', seats: 4 },
    { n: 7, x: 170, y: 130, r: 18, zone: 'صالة', seats: 4 },
    { n: 8, x: 230, y: 130, r: 18, zone: 'صالة', seats: 4 },
    { n: 9, x: 280, y: 100, r: 18, zone: 'بار', seats: 2 },
    { n: 10, x: 80, y: 182, r: 22, zone: 'تراس', seats: 6 },
    { n: 11, x: 160, y: 182, r: 22, zone: 'تراس', seats: 6 },
    { n: 12, x: 240, y: 182, r: 22, zone: 'تراس', seats: 6 }
  ],
  staff: [
    { id: 'st1', name: 'أحمد سامي', role: 'manager', active: true },
    { id: 'st2', name: 'منة الله فتحي', role: 'cashier', active: true },
    { id: 'st3', name: 'كريم عبد الله', role: 'kitchen', active: true },
    { id: 'st4', name: 'سلمى منير', role: 'waiter', active: true }
  ],
  roles: [
    { id: 'manager', ar: 'مدير', perms: ['orders', 'menu', 'staff', 'tables', 'stats', 'settings'] },
    { id: 'cashier', ar: 'كاشير', perms: ['orders', 'stats'] },
    { id: 'kitchen', ar: 'مطبخ', perms: ['orders'] },
    { id: 'waiter', ar: 'ويتر', perms: ['orders', 'tables'] }
  ],
  settings: {
    service: 12,
    tax: 14,
    autoKitchen: true,
    dwellNew: 25,
    dwellCook: 55,
    dwellReady: 30
  }
};
