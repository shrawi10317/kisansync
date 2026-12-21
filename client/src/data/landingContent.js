import {
  BellRing,
  CalendarCheck,
  ClipboardCheck,
  Gauge,
  IndianRupee,
  MapPin,
  ShieldCheck,
  Sprout,
  Ticket,
  Timer,
  UserPlus,
  Users,
} from 'lucide-react';

// All text shown on the landing page lives here so sections stay presentational.

export const NAV_LINKS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#centres', label: 'Centres' },
  { href: '#benefits', label: 'For farmers' },
];

export const HERO = {
  eyebrow: 'Farmer procurement scheduling',
  titleLines: ['Smart Procurement.', 'Less Waiting.', 'Better Coordination.'],
  description:
    'KisanSync connects farmers with government procurement centres. Find a nearby centre, book a slot, carry a digital token and see a waiting time that updates with what is actually happening at the centre.',
  points: ['Book from any phone', 'Waiting time that stays honest', 'Procurement and payment status in one place'],
};

export const STEPS = [
  { icon: UserPlus, title: 'Register', text: 'Create your farmer account with your mobile number and village details.' },
  { icon: MapPin, title: 'Find a centre', text: 'See nearby procurement centres with their queue and availability.' },
  { icon: CalendarCheck, title: 'Book a slot', text: 'Choose your crop, quantity and a time that suits you.' },
  { icon: Ticket, title: 'Get your token', text: 'A digital token is issued instantly. No paper slip to lose.' },
  { icon: Timer, title: 'Track and get paid', text: 'Follow your queue position, procurement progress and payment status.' },
];

export const FEATURES = [
  { icon: MapPin, title: 'Centre locator', text: 'An interactive map of procurement centres around you, with distance and current load.' },
  { icon: CalendarCheck, title: 'Slot booking', text: 'Reserve a time instead of arriving early and hoping for a turn.' },
  { icon: Ticket, title: 'Digital tokens', text: 'Every booking carries a token you can show at the gate from your phone.' },
  { icon: BellRing, title: 'Timely alerts', text: 'Booking confirmations, delay notices and centre announcements as they happen.' },
  { icon: IndianRupee, title: 'Payment tracking', text: 'Know where your procurement and payment stand without repeat visits.' },
  { icon: ShieldCheck, title: 'Role-based access', text: 'Farmers, officers and administrators each see only what they are meant to.' },
];

export const CAPACITY_FEATURE = {
  icon: Gauge,
  tag: 'What makes KisanSync different',
  title: 'Capacity-aware dynamic queue',
  text: 'Fixed tokens assume the day goes to plan. KisanSync recalculates every waiting time from live centre conditions: working weighing machines, staff on duty and how the queue is really moving.',
  example: {
    label: 'Example',
    before: { machines: '3 of 3 machines running', wait: '20 min' },
    after: { machines: '2 of 3 machines running', wait: '30 min' },
    note: 'Farmers in the queue are told about the change straight away.',
  },
};

// Sample rows for the locator preview. Real centres load after login.
export const SAMPLE_CENTRES = [
  { name: 'Centre A', area: 'Main mandi yard', distance: '4 km', queue: 'Low', wait: '~15 min', pin: { top: '24%', left: '22%' } },
  { name: 'Centre B', area: 'Block procurement depot', distance: '9 km', queue: 'Moderate', wait: '~35 min', pin: { top: '62%', left: '74%' } },
  { name: 'Centre C', area: 'Co-operative society godown', distance: '13 km', queue: 'High', wait: '~70 min', pin: { top: '72%', left: '30%' } },
];

export const QUEUE_BADGE = {
  Low: 'bg-leaf/15 text-forest ring-leaf/40',
  Moderate: 'bg-gold/20 text-[#7a5a0c] ring-gold/60',
  High: 'bg-red-50 text-red-700 ring-red-200',
};

export const BENEFITS = [
  { title: 'Fewer hours in line', text: 'Arrive close to your turn instead of waiting from dawn.' },
  { title: 'Plan your trip', text: 'Compare centres before you load the trolley.' },
  { title: 'No surprises', text: 'If a machine stops or staff change, your waiting time changes with it.' },
  { title: 'Everything on record', text: 'Bookings, tokens, procurement and payments stay in your history.' },
];

export const ROLES = [
  {
    icon: Sprout,
    title: 'Farmers',
    text: 'Book slots, carry a digital token and follow your queue and payment.',
    actions: [
      { to: '/register', label: 'Register', variant: 'primary' },
      { to: '/login', label: 'Farmer Login', variant: 'outline' },
    ],
  },
  {
    icon: ClipboardCheck,
    title: 'Centre officers',
    text: 'Run the daily queue, update machines and staff, and record procurement.',
    actions: [{ to: '/officer/login', label: 'Officer Login', variant: 'outline' }],
  },
  {
    icon: Users,
    title: 'Administrators',
    text: 'Manage centres, officers, crop categories and scheduling rules.',
    actions: [{ to: '/admin/login', label: 'Admin Login', variant: 'outline' }],
  },
];

export const FOOTER = {
  tagline: 'From token-based scheduling to intelligent procurement coordination.',
  // Replace with the real helpdesk details before going live.
  contact: {
    email: 'support@kisansync.example',
    phone: '1800-000-0000',
    hours: 'Mon to Sat, 9 am to 6 pm',
  },
  columns: [
    {
      title: 'Platform',
      links: [
        { href: '#how-it-works', label: 'How it works' },
        { href: '#features', label: 'Features' },
        { href: '#centres', label: 'Centre locator' },
        { href: '#benefits', label: 'Benefits for farmers' },
      ],
    },
    {
      title: 'Sign in',
      links: [
        { to: '/login', label: 'Farmer Login' },
        { to: '/register', label: 'Farmer Registration' },
        { to: '/officer/login', label: 'Officer Login' },
        { to: '/admin/login', label: 'Administrator Login' },
      ],
    },
  ],
};
