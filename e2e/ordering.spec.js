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
