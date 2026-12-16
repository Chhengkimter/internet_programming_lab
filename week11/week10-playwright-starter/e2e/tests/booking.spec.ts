import { test, expect } from '../fixtures';
import { STATE } from '../test-env';

// Part D: every test starts logged in as Dara (needs C5)
// and gets its own event from the createEvent fixture (see fixtures.ts):
//   const event = await createEvent({ capacity: 5 });
test.use({ storageState: STATE.student });

test('D1: a student books seats and sees them in My bookings', async ({ page, createEvent }) => {
  const event = await createEvent({ capacity: 5 });
  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('2');
  await page.getByRole('button', { name: 'Book' }).click();

  await expect(page).toHaveURL('/my-bookings');
  const row = page.getByRole('listitem').filter({ hasText: event.title });
  await expect(row).toContainText('2 seats');
});

test('D2: cancelling a booking asks first, then gives the seats back', async ({ page, createEvent, organiserApi }) => {
  const event = await createEvent({ capacity: 5 });
  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('3');
  await page.getByRole('button', { name: 'Book' }).click();

  await expect(page).toHaveURL('/my-bookings');
  const row = page.getByRole('listitem').filter({ hasText: event.title });
  await expect(row).toBeVisible();

  page.once('dialog', async (dialog) => {
    expect(dialog.message()).toContain(`Cancel 3 seat(s) for ${event.title}?`);
    await dialog.accept();
  });
  await row.getByRole('button', { name: 'Cancel' }).click();

  await expect(row).toBeHidden();
  const res = await organiserApi.get(`/events/${event.id}`);
  expect(res.ok()).toBe(true);
  const updated = (await res.json()) as { booked: number };
  expect(updated.booked).toBe(0);
});

test('D3: asking for more seats than are left shows an error and books nothing', async ({ page, createEvent }) => {
  const event = await createEvent({ capacity: 3 });
  await page.goto(`/events/${event.id}`);

  const bookingPosts: string[] = [];
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().includes(`/events/${event.id}/bookings`)) {
      bookingPosts.push(req.url());
    }
  });

  await page.getByLabel('Seats').fill('4');
  await page.getByRole('button', { name: 'Book' }).click();

  await expect(page.getByText('You can book at most 3 seats.')).toBeVisible();
  await expect(page).toHaveURL(`/events/${event.id}`);
  expect(bookingPosts).toEqual([]);
});

test('D4: booking the same event twice is refused', async ({ page, createEvent }) => {
  const event = await createEvent({ capacity: 5 });
  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('1');
  await page.getByRole('button', { name: 'Book' }).click();
  await expect(page).toHaveURL('/my-bookings');

  await page.goto(`/events/${event.id}`);
  await page.getByLabel('Seats').fill('1');
  await page.getByRole('button', { name: 'Book' }).click();

  await expect(page.getByRole('alert')).toContainText('You already booked this event');
});
