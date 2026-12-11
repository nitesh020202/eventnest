// Creates the platform admin and a demo organization with one published event
// and some registrations, so the app has data to look at right after setup.
// Run with: npm run db:seed (safe to run again; it resets the demo org).
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config({ quiet: true });
const prisma = new PrismaClient();

const DEMO_EMAIL = 'demo@eventnest.dev';
const DEMO_PASSWORD = 'Demo@1234';

const id = () => crypto.randomBytes(5).toString('hex');
const daysFromNow = (days, hour = 10, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
};

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@eventnest.dev').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@1234';
  await prisma.admin.upsert({
    where: { email: adminEmail },
    update: { passwordHash: await bcrypt.hash(adminPassword, 10) },
    create: { email: adminEmail, passwordHash: await bcrypt.hash(adminPassword, 10) },
  });

  await prisma.organization.deleteMany({ where: { email: DEMO_EMAIL } });
  const org = await prisma.organization.create({
    data: {
      name: 'CodeCraft Community',
      email: DEMO_EMAIL,
      phone: '+91 98765 43210',
      description: 'A student-run developer community hosting hackathons, workshops and meetups.',
      passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10),
    },
  });

  const startsAt = daysFromNow(24, 9, 30);
  const endsAt = daysFromNow(24, 18, 0);

  const page = {
    template: 'classic',
    theme: { primary: '#7c3aed', background: '#ffffff', text: '#0f172a', font: 'Poppins', radius: 'lg' },
    hero: {
      heading: 'TechFest 2027',
      subheading: 'A full day of talks, hands-on workshops and a 6-hour build sprint for students who love building things.',
      bannerUrl: null,
      ctaText: 'Grab your pass',
    },
    highlights: ['12 speakers', '4 hands-on workshops', 'Prizes worth ₹1,00,000', 'Free lunch & swag'],
    sections: [
      {
        id: id(),
        type: 'about',
        title: 'About TechFest',
        visible: true,
        data: {
          text: 'TechFest is our yearly festival for student developers. Spend the morning learning from engineers who ship real products, the afternoon building with your team, and the evening demoing what you made.\n\nNo prior experience needed. Bring a laptop and your curiosity.',
        },
      },
      {
        id: id(),
        type: 'schedule',
        title: 'Schedule',
        visible: true,
        data: {
          items: [
            { time: '09:30 AM', title: 'Check-in & breakfast', description: 'Collect your badge and swag kit.' },
            { time: '10:30 AM', title: 'Keynote: Building for the next billion users', description: '' },
            { time: '12:00 PM', title: 'Workshops (pick one)', description: 'Web performance, intro to LLM apps, cloud basics, UI design.' },
            { time: '01:00 PM', title: 'Lunch', description: '' },
            { time: '02:00 PM', title: 'Build sprint', description: 'Teams of up to 4 build around a theme announced on the day.' },
            { time: '05:00 PM', title: 'Demos & prizes', description: '' },
          ],
        },
      },
      {
        id: id(),
        type: 'speakers',
        title: 'Speakers',
        visible: true,
        data: {
          items: [
            { name: 'Ananya Rao', role: 'Staff Engineer, Fintech startup', bio: 'Works on payments infrastructure at scale.' },
            { name: 'Rahul Mehta', role: 'Product Designer', bio: 'Designs tools used by millions of small businesses.' },
            { name: 'Sara Khan', role: 'Developer Advocate', bio: 'Teaches cloud and DevOps to student communities.' },
          ],
        },
      },
      {
        id: id(),
        type: 'sponsors',
        title: 'Sponsors',
        visible: true,
        data: { items: [{ name: 'CloudNine' }, { name: 'ByteWorks' }, { name: 'DevHub' }, { name: 'PixelLabs' }] },
      },
      {
        id: id(),
        type: 'venue',
        title: 'Venue',
        visible: true,
        data: { address: 'Main Auditorium, Pune Institute of Technology, Pune, Maharashtra', notes: 'Parking is available at Gate 2.', showMap: true },
      },
      {
        id: id(),
        type: 'faqs',
        title: 'FAQs',
        visible: true,
        data: {
          items: [
            { q: 'Who can attend?', a: 'Any student or recent graduate. Professionals can register with the General pass.' },
            { q: 'Do I need a team?', a: 'No. You can form a team on the day during the build sprint.' },
            { q: 'Is it really free?', a: 'Yes. All passes are free, but seats are limited.' },
          ],
        },
      },
      {
        id: id(),
        type: 'contact',
        title: 'Contact us',
        visible: true,
        data: { email: 'hello@codecraft.dev', phone: '+91 98765 43210', note: 'We usually reply within a day.' },
      },
    ],
  };

  const event = await prisma.event.create({
    data: {
      orgId: org.id,
      slug: 'techfest-2027',
      name: 'TechFest 2027',
      description: 'A full day of talks, hands-on workshops and a build sprint for student developers.',
      category: 'Hackathon',
      startsAt,
      endsAt,
      mode: 'OFFLINE',
      venue: 'Main Auditorium, Pune Institute of Technology, Pune',
      organizerName: 'CodeCraft Community',
      contactEmail: 'hello@codecraft.dev',
      contactPhone: '+91 98765 43210',
      status: 'PUBLISHED',
      maxCapacity: 300,
      regStartsAt: daysFromNow(-12, 0),
      regEndsAt: daysFromNow(23, 23, 59),
      page: JSON.stringify(page),
      formFields: {
        create: [
          { label: 'Full name', type: 'text', required: true, role: 'name', placeholder: 'Your full name', position: 0 },
          { label: 'Email', type: 'email', required: true, role: 'email', placeholder: 'you@example.com', position: 1 },
          { label: 'Phone', type: 'phone', required: true, role: 'phone', placeholder: '+91 98765 43210', position: 2 },
          { label: 'College / University', type: 'text', required: true, position: 3 },
          {
            label: 'Year of study',
            type: 'select',
            required: true,
            options: JSON.stringify(['1st year', '2nd year', '3rd year', '4th year', 'Graduated']),
            position: 4,
          },
          {
            label: 'T-shirt size',
            type: 'radio',
            required: false,
            options: JSON.stringify(['S', 'M', 'L', 'XL']),
            position: 5,
          },
          {
            label: 'Interests',
            type: 'checkbox',
            required: false,
            options: JSON.stringify(['Web', 'AI / ML', 'Cloud', 'Design', 'Security']),
            position: 6,
          },
        ],
      },
      ticketCategories: {
        create: [
          { name: 'Student Pass', description: 'For current students. Carry your college ID.', quantity: 200, position: 0 },
          { name: 'General', description: 'For graduates and professionals.', quantity: 80, position: 1 },
          { name: 'VIP', description: 'Front-row seats and speaker dinner.', quantity: 20, position: 2 },
        ],
      },
    },
    include: { formFields: true, ticketCategories: true },
  });

  const people = [
    ['Aarav Sharma', 'aarav.sharma'], ['Diya Patel', 'diya.patel'], ['Vihaan Gupta', 'vihaan.g'],
    ['Ishita Verma', 'ishita.v'], ['Kabir Singh', 'kabir.singh'], ['Meera Nair', 'meera.nair'],
    ['Arjun Reddy', 'arjun.r'], ['Saanvi Joshi', 'saanvi.j'], ['Reyansh Iyer', 'reyansh.iyer'],
    ['Anika Desai', 'anika.d'], ['Vivaan Kulkarni', 'vivaan.k'], ['Myra Kapoor', 'myra.kapoor'],
    ['Aditya Bose', 'aditya.bose'], ['Kiara Menon', 'kiara.m'], ['Rohan Das', 'rohan.das'],
    ['Tara Pillai', 'tara.p'], ['Krish Malhotra', 'krish.m'], ['Nisha Rao', 'nisha.rao'],
  ];
  const colleges = ['PICT Pune', 'COEP', 'VIT Pune', 'MIT WPU', 'IIIT Pune'];
  const years = ['1st year', '2nd year', '3rd year', '4th year'];
  const field = (label) => event.formFields.find((f) => f.label === label);
  const tickets = event.ticketCategories.sort((a, b) => a.position - b.position);

  for (const [i, [name, handle]] of people.entries()) {
    const ticket = tickets[i % 6 === 5 ? 2 : i % 3 === 2 ? 1 : 0];
    const values = {
      'Full name': name,
      Email: `${handle}@example.com`,
      Phone: `+91 9${String(800000000 + i * 7919).slice(0, 9)}`,
      'College / University': colleges[i % colleges.length],
      'Year of study': years[i % years.length],
      'T-shirt size': ['S', 'M', 'L', 'XL'][i % 4],
      Interests: [['Web'], ['AI / ML', 'Cloud'], ['Design'], ['Security', 'Web']][i % 4],
    };
    const answers = event.formFields
      .sort((a, b) => a.position - b.position)
      .map((f) => ({ fieldId: f.id, label: f.label, type: f.type, value: values[f.label] }));

    await prisma.registration.create({
      data: {
        code: `EVN-DEMO${String(i + 1).padStart(4, '0')}`,
        eventId: event.id,
        ticketCategoryId: ticket.id,
        name,
        email: values.Email,
        phone: values.Phone,
        answers: JSON.stringify(answers),
        createdAt: daysFromNow(-Math.floor((people.length - i) / 2), 9 + (i % 9), (i * 13) % 60),
      },
    });
    await prisma.ticketCategory.update({ where: { id: ticket.id }, data: { sold: { increment: 1 } } });
  }
  await prisma.event.update({ where: { id: event.id }, data: { registeredCount: people.length } });

  // A finished event, so "past events" isn't empty
  await prisma.event.create({
    data: {
      orgId: org.id,
      slug: 'intro-to-git-workshop',
      name: 'Intro to Git Workshop',
      description: 'A beginner-friendly evening workshop on Git and GitHub.',
      category: 'Workshop',
      startsAt: daysFromNow(-20, 17),
      endsAt: daysFromNow(-20, 19),
      mode: 'ONLINE',
      onlineUrl: 'https://meet.example.com/git-workshop',
      organizerName: 'CodeCraft Community',
      contactEmail: 'hello@codecraft.dev',
      status: 'PUBLISHED',
      page: JSON.stringify({
        ...page,
        template: 'minimal',
        hero: { heading: 'Intro to Git Workshop', subheading: 'Learn version control from scratch.', bannerUrl: null, ctaText: 'Register' },
        highlights: [],
        sections: page.sections.filter((s) => ['about', 'faqs', 'contact'].includes(s.type)),
      }),
      formFields: {
        create: [
          { label: 'Full name', type: 'text', required: true, role: 'name', position: 0 },
          { label: 'Email', type: 'email', required: true, role: 'email', position: 1 },
        ],
      },
      ticketCategories: { create: [{ name: 'General', quantity: 50, position: 0 }] },
    },
  });

  console.log('Seed complete.');
  console.log(`  Organization: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  console.log(`  Admin:        ${adminEmail} / ${adminPassword}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
