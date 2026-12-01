import type { Room } from '@/types';

export const SAMPLE_ROOMS: Room[] = [
  {
    id: 'r1',
    name: 'Aurora Hall',
    building: 'North Wing',
    capacity: 40,
    blocked: false,
    bookings: [
      { start: 540, end: 600, bookedBy: 'Dr. Patel — Calculus I' },
      { start: 780, end: 840, bookedBy: 'Ms. Lee — Study Group' },
    ],
  },
  {
    id: 'r2',
    name: 'Beacon Lab',
    building: 'East Wing',
    capacity: 24,
    blocked: false,
    bookings: [
      { start: 600, end: 690, bookedBy: 'Prof. Ng — Robotics' },
    ],
  },
  {
    id: 'r3',
    name: 'Cascade Room',
    building: 'South Wing',
    capacity: 60,
    blocked: true,
    bookings: [
      { start: 480, end: 540, bookedBy: 'Facilities Maintenance' },
    ],
  },
  {
    id: 'r4',
    name: 'Delta Studio',
    building: 'West Wing',
    capacity: 18,
    blocked: false,
    bookings: [
      { start: 870, end: 930, bookedBy: 'Mr. Ortiz — Design Critique' },
      { start: 1020, end: 1080, bookedBy: 'Ms. Khan — Film Club' },
    ],
  },
];
