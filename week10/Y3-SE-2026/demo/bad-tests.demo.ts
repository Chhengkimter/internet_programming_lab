import { Test } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { BookingsService } from '../src/bookings/bookings.service.js';
import { createPrismaMock, type PrismaMock } from '../src/testing/prisma-mock.js';
import { aBooking, anEvent, dara } from '../src/testing/fixtures.js';

// Slide 9, Activity 1: "Find the bad test".
// These are the BAD unit tests from the slide, next to a GOOD version of each.
// Run them with: npm run test:demo
// Then break BookingsService.create on purpose (see README) and run again:
// the bad tests stay green, the good ones go red.
describe('Activity 1: bad tests vs good tests (BookingsService)', () => {
  let service: BookingsService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const moduleRef = await Test.createTestingModule({
      providers: [BookingsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(BookingsService);
    // A happy fake database, so that create() does not crash
    prisma.event.findUnique.mockResolvedValue(anEvent({ capacity: 30, booked: 27 }));
    prisma.event.updateMany.mockResolvedValue({ count: 1 });
    prisma.booking.create.mockResolvedValue(aBooking());
  });

  // ---- Test 1: no assertion. Breaks rule 4 "can fail". ----
  it('BAD test 1: books seats (no expect at all)', async () => {
    await service.create(2, { seats: 2 }, dara);
  });

  it('GOOD test 1: books seats for the logged-in user', async () => {
    await service.create(2, { seats: 2 }, dara);
    expect(prisma.booking.create).toHaveBeenCalledWith({
      data: { seats: 2, eventId: 2, userId: dara.id },
    });
  });

  // ---- Test 2: the promise is not awaited. Breaks rule 4 "can fail". ----
  // Exactly as on the slide. Vitest 4 prints a "was not awaited" warning and
  // still checks it at the end of the test (Jest would not), so here it stays red
  // when the code is wrong. Do not count on that: always await.
  it('BAD test 2: 404 for a missing event (no await)', () => {
    prisma.event.findUnique.mockResolvedValue(null);
    void expect(service.create(99, { seats: 1 }, dara)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('GOOD test 2: 404 for a missing event', async () => {
    prisma.event.findUnique.mockResolvedValue(null); // arrange the null on purpose
    await expect(service.create(99, { seats: 1 }, dara)).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  // ---- Test 5: tests the mock, never calls the service. Can never fail. ----
  it('BAD test 5: tests the fake, not the service', async () => {
    prisma.event.findUnique.mockResolvedValue(anEvent());
    const e = await prisma.event.findUnique({});
    expect(e).toEqual(anEvent());
  });
});
