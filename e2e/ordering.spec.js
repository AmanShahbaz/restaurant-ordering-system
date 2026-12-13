const { test, expect } = require('@playwright/test');

// Each person gets a separate browser context, like a separate computer
async function openAs(browser, name, path) {
  const page = await (await browser.newContext()).newPage();
  await page.goto('/#/login');
  await page.getByLabel('Email').fill(`${name}@demo.com`);
  await page.getByLabel('Password').fill(`${name}123`);
  await page.locator('form').getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText('● Live')).toBeVisible();
  await page.goto(`/#${path}`);
  return page;
}

test('a new customer orders and follows the order live while the kitchen works on it', async ({ browser }) => {
  const kitchen = await openAs(browser, 'kitchen', '/kitchen');
  await expect(kitchen.getByRole('heading', { name: 'Kitchen board' })).toBeVisible();

  // Register
  const customer = await (await browser.newContext()).newPage();
  const name = `Test ${Date.now()}`;
  await customer.goto('/#/register');
  await customer.getByLabel('Full name').fill(name);
  await customer.getByLabel('Email').fill(`test${Date.now()}@example.com`);
  await customer.getByLabel('Password', { exact: true }).fill('secret123');
  await customer.getByLabel('Confirm password').fill('secret123');
  await customer.locator('form').getByRole('button', { name: 'Sign up' }).click();

  // Order two naans for delivery
  const naan = customer.locator('.dish', { hasText: 'Garlic Naan' });
  await naan.getByRole('button', { name: 'Add' }).click();
  await naan.getByRole('button', { name: 'Add' }).click();
  await customer.getByRole('link', { name: /Cart/ }).click();
  await customer.getByRole('radio', { name: /Delivery/ }).check();
  await customer.getByLabel('Delivery address').fill('12 Mall Road, Lahore');
  await customer.getByLabel('Phone number').fill('03001234567');
  await customer.getByRole('button', { name: 'Place order' }).click();
  await expect(customer.getByRole('heading', { name: 'In progress' })).toBeVisible();

  // The kitchen never reloads its page: every change arrives by WebSocket
  const ticket = kitchen.locator('.ticket', { hasText: name });
  await expect(ticket).toContainText('12 Mall Road, Lahore');
  const badge = customer.locator('.order .status');
  await ticket.getByRole('button', { name: 'Start preparing' }).click();
  await expect(badge).toHaveText('Preparing');
  await ticket.getByRole('button', { name: 'Mark ready' }).click();
  await expect(badge).toHaveText('Ready');
  await ticket.getByRole('button', { name: 'Complete' }).click();
  await expect(customer.getByRole('heading', { name: 'Past orders' })).toBeVisible();
});

test('when an admin marks a dish as sold out, customers see it at once', async ({ browser }) => {
  const admin = await openAs(browser, 'admin', '/admin/menu');
  const customer = await openAs(browser, 'customer', '/menu');
  const dish = customer.locator('.dish', { hasText: 'Dahi Bhalla' });
  const toggle = admin.locator('tr', { hasText: 'Dahi Bhalla' }).locator('.switch span');

  await expect(dish.getByRole('button', { name: 'Add' })).toBeVisible();
  await toggle.click();
  await expect(dish).toContainText('Sold out');
  await toggle.click(); // put it back
  await expect(dish.getByRole('button', { name: 'Add' })).toBeVisible();
});

test('an admin can add and remove a kitchen account', async ({ browser }) => {
  const admin = await openAs(browser, 'admin', '/admin/users');
  admin.on('dialog', (dialog) => dialog.accept());
  const email = `staff${Date.now()}@example.com`;
  await admin.getByLabel('Full name').fill('Temporary Cook');
  await admin.getByLabel('Email').fill(email);
  await admin.getByLabel('Password').fill('secret123');
  await admin.getByRole('button', { name: 'Add user' }).click();

  const row = admin.locator('tr', { hasText: email });
  await expect(row.getByRole('combobox')).toHaveValue('staff');
  await row.getByRole('button', { name: 'Delete' }).click();
  await expect(row).toHaveCount(0);
});

test('a customer cannot open the kitchen board', async ({ browser }) => {
  const customer = await openAs(browser, 'customer', '/kitchen');
  await expect(customer.getByRole('heading', { name: 'Access denied' })).toBeVisible();
});

test('a visitor sends feedback and the admin sees it live', async ({ browser }) => {
  const admin = await openAs(browser, 'admin', '/admin/feedback');
  const visitor = await (await browser.newContext()).newPage();
  const message = `Great karahi! ${Date.now()}`;

  await visitor.goto('/#/menu');
  await visitor.locator('footer').getByRole('link', { name: 'Feedback' }).click();
  await visitor.getByRole('radio', { name: '4 stars' }).click();
  await visitor.getByLabel('Your name').fill('Visitor');
  await visitor.getByLabel('Your email').fill('visitor@example.com');
  await visitor.getByLabel('Message').fill(message);
  await visitor.getByRole('button', { name: 'Send feedback' }).click();
  await expect(visitor.getByRole('heading', { name: /Thank you/ })).toBeVisible();

  await expect(admin.locator('article', { hasText: message })).toBeVisible();
});

test('the cart shows when delivery becomes free', async ({ browser }) => {
  const customer = await openAs(browser, 'customer', '/menu');
  const karahi = customer.locator('.dish', { hasText: 'Chicken Karahi' });
  await expect(customer.locator('.announcement')).toContainText('Free delivery');
  await expect(karahi.locator('img')).toBeVisible();

  await karahi.getByRole('button', { name: 'Add' }).click();
  await customer.goto('/#/cart');
  await customer.getByRole('radio', { name: /Delivery/ }).check();
  await expect(customer.locator('.free-hint')).toContainText('more for free delivery');
  for (let i = 0; i < 2; i++) await customer.getByRole('button', { name: /Increase Chicken Karahi/ }).click();
  await expect(customer.locator('.free-hint')).toContainText('You get free delivery');
  for (let i = 0; i < 3; i++) await customer.getByRole('button', { name: /Decrease Chicken Karahi/ }).click();
});

test('the navbar Categories menu shows only that category, smoothly in the menu page', async ({ browser }) => {
  const page = await (await browser.newContext()).newPage();
  await page.goto('/#/menu');
  await page.locator('#main-nav').getByRole('button', { name: /Categories/ }).click();
  await page.locator('.nav-menu').getByRole('link', { name: 'Burgers' }).click();
  await expect(page).toHaveURL(/#\/menu\?category=/);
  await expect(page.locator('.menu-heading')).toContainText('Burgers · 2 dishes');
  await expect(page.locator('.dish h3')).toHaveText(['Zinger Burger', 'Smash Beef Burger']);
  await expect(page.getByRole('tab', { name: 'Burgers' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'All' }).click();
  await expect(page.locator('.menu-heading')).toContainText('All dishes');
});

test('clicking a dish opens its details, and the chosen quantity goes into the cart', async ({ browser }) => {
  const customer = await openAs(browser, 'customer', '/menu');
  await customer.locator('.dish', { hasText: 'Margherita Pizza' }).locator('img').click();
  const modal = customer.getByRole('dialog');
  await expect(modal.getByRole('heading', { name: 'Margherita Pizza (Medium)' })).toBeVisible();
  await expect(modal).toContainText('Pizza');
  await expect(modal).toContainText('Rs 1,100');
  await modal.getByRole('button', { name: 'Increase quantity' }).click();
  await modal.getByRole('button', { name: 'Increase quantity' }).click();
  await expect(modal.getByRole('button', { name: /Add to cart/ })).toContainText('Rs 3,300');
  await modal.getByRole('button', { name: /Add to cart/ }).click();
  await expect(modal).toBeHidden();
  await expect(customer.locator('.cart-link .badge')).toHaveText('3');

  // Escape closes it too
  await customer.getByRole('button', { name: 'Club Sandwich', exact: true }).click();
  await expect(customer.getByRole('dialog')).toBeVisible();
  await customer.keyboard.press('Escape');
  await expect(customer.getByRole('dialog')).toBeHidden();

  // tidy up the cart for other tests
  await customer.goto('/#/cart');
  await customer.getByRole('button', { name: 'Remove' }).click();
});

test('the sales dashboard updates live when an order is placed', async ({ browser }) => {
  const admin = await openAs(browser, 'admin', '/admin/dashboard');
  await expect(admin.getByRole('heading', { name: 'Sales dashboard' })).toBeVisible();
  const tile = admin.locator('.stat-tile', { hasText: 'Total orders' }).locator('.stat-value');
  const before = Number((await tile.innerText()).replace(/,/g, ''));

  const customer = await openAs(browser, 'customer', '/menu');
  await customer.locator('.dish', { hasText: 'Zinger Burger' }).getByRole('button', { name: 'Add' }).click();
  await customer.goto('/#/cart');
  await customer.getByLabel('Phone number').fill('03001234567');
  await customer.getByRole('button', { name: 'Place order' }).click();
  await expect(customer.getByRole('heading', { name: 'In progress' })).toBeVisible();

  await expect(tile).toHaveText(String(before + 1));
  await expect(admin.locator('.recent-orders li').first()).toContainText('Zinger Burger');
  await expect(admin.locator('.order-history tbody tr').first()).toContainText('Zinger Burger');
  await expect(admin.locator('.top-items')).toContainText('Zinger Burger');
});

test('a visitor who is not logged in sees menu changes live (defect D1 fix)', async ({ browser }) => {
  const admin = await openAs(browser, 'admin', '/admin/menu');
  const guest = await (await browser.newContext()).newPage();
  await guest.goto('/#/menu');
  const dish = guest.locator('.dish', { hasText: 'Dahi Bhalla' });
  await expect(dish.getByRole('link', { name: 'Log in to order' })).toBeVisible();
  const toggle = admin.locator('tr', { hasText: 'Dahi Bhalla' }).locator('.switch span');
  await toggle.click();
  await expect(dish).toContainText('Sold out');
  await toggle.click();
  await expect(dish.getByRole('link', { name: 'Log in to order' })).toBeVisible();
});

test('on a phone the navigation folds into a menu button', async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 800 } })).newPage();
  await page.goto('/#/menu');
  const toggle = page.getByRole('button', { name: 'Open menu' });
  await expect(toggle).toBeVisible();
  await expect(page.locator('#main-nav')).toBeHidden();
  await toggle.click();
  await expect(page.locator('#main-nav')).toBeVisible();
  await page.locator('#main-nav').getByRole('button', { name: /Categories/ }).click();
  await page.locator('.nav-menu').getByRole('link', { name: 'Desserts' }).click();
  await expect(page.locator('#main-nav')).toBeHidden(); // closes after choosing
  await expect(page.locator('.menu-heading')).toContainText('Desserts');
});

test('a customer and the kitchen can print the bill, and only the receipt is printed', async ({ browser }) => {
  const customer = await openAs(browser, 'customer', '/menu');
  await customer.locator('.dish', { hasText: 'Beef Biryani' }).getByRole('button', { name: 'Add' }).click();
  await customer.locator('.dish', { hasText: 'Garlic Naan' }).getByRole('button', { name: 'Add' }).click();
  await customer.goto('/#/cart');
  await customer.getByRole('radio', { name: /Delivery/ }).check();
  await customer.getByLabel('Delivery address').fill('12 Mall Road, Lahore');
  await customer.getByLabel('Phone number').fill('03001234567');
  await customer.getByRole('button', { name: 'Place order' }).click();
  await expect(customer.getByRole('heading', { name: 'In progress' })).toBeVisible();

  // Count calls to the browser's print dialog instead of opening it
  await customer.evaluate(() => {
    window.printCalls = 0;
    window.print = () => window.printCalls++;
  });
  await customer.locator('.order').first().getByRole('button', { name: /Print bill/ }).click();
  const bill = customer.locator('#printable-bill');
  await expect(bill).toContainText('BILL / RECEIPT');
  await expect(bill).toContainText('Beef Biryani');
  await expect(bill).toContainText('Rs 1,070'); // subtotal 950 + 120
  await expect(bill).toContainText('Rs 150'); // delivery fee
  await expect(bill).toContainText('Rs 1,220'); // total
  await expect(bill).toContainText('Cash on delivery');
  await customer.getByRole('button', { name: /Print bill/ }).last().click();
  expect(await customer.evaluate(() => window.printCalls)).toBe(1);

  // In print view only the bill is shown: no navbar, menu or buttons
  await customer.emulateMedia({ media: 'print' });
  await expect(bill).toBeVisible();
  await expect(customer.locator('.navbar')).toBeHidden();
  await expect(customer.locator('.bill-actions')).toBeHidden();
  await customer.emulateMedia({ media: 'screen' });
  await customer.keyboard.press('Escape');
  await expect(bill).toBeHidden();

  // The kitchen can print the same order's bill from its ticket
  const kitchen = await openAs(browser, 'kitchen', '/kitchen');
  await kitchen.locator('.ticket').first().getByRole('button', { name: /Print bill/ }).click();
  await expect(kitchen.locator('#printable-bill')).toContainText('12 Mall Road, Lahore');
});

test('a customer chooses card payment at checkout and the order shows as paid everywhere', async ({ browser }) => {
  const customer = await openAs(browser, 'customer', '/menu');
  await customer.locator('.dish', { hasText: 'Club Sandwich' }).getByRole('button', { name: 'Add' }).click();
  await customer.goto('/#/cart');
  await customer.getByLabel('Phone number').fill('03001234567');

  // Four methods; pay-now methods are clearly marked as a demo
  const options = customer.locator('.payment-option');
  await expect(options).toHaveText([/Cash at pickup/, /Card at pickup/, /Online payment/, /Card payment/]);
  await expect(customer.getByRole('radio', { name: /Cash at pickup/ })).toBeChecked();
  await customer.getByRole('radio', { name: /Card payment/ }).check();
  await expect(customer.locator('.demo-payment')).toContainText('no money is taken');
  await customer.getByRole('button', { name: 'Pay Rs 750 & place order' }).click();

  const order = customer.locator('.order').first();
  await expect(order).toContainText('Card payment');
  const number = (await order.locator('.order-head strong').innerText()).replace('Order ', ''); // e.g. "#1005"
  await expect(order.locator('.pay-tag')).toHaveText(/Paid/);
  await order.getByRole('button', { name: /Print bill/ }).click();
  await expect(customer.locator('#printable-bill')).toContainText('Card payment – Paid');
  await expect(customer.locator('#printable-bill')).toContainText(/Payment ref: DEMO-/);

  const kitchen = await openAs(browser, 'kitchen', '/kitchen');
  await expect(kitchen.locator('.ticket', { hasText: number }).locator('.ticket-pay')).toHaveText('✅ Paid · Card payment');
});
