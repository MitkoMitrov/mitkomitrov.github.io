// Homepage copy based on the supplied CV; operational counts are intentionally omitted.
export const profile = {
  name: 'Mitko Mitrov',
  email: 'mitkomitrov09@gmail.com',
  github: 'https://github.com/MitkoMitrov',
  linkedin: 'https://www.linkedin.com/in/mitko-mitrov-14aa3b191/',
  bio: [
    'I’m a full-stack software engineer building products with C#, ASP.NET Core and React. I work across APIs, databases and user interfaces, connecting technical decisions to how a product is actually used.',
    'My experience spans modernizing legacy systems, designing multi-tenant web platforms and integrating software with hardware. I value maintainable architecture, thoughtful interfaces and reliable releases—and share the lessons I learn through my articles.',
  ],
};

// Primary navigation points to content pages and the experience timeline.
export const navigation = [
  {label: 'Paraskeva', href: '/paraskeva/'},
  {label: 'Articles', href: '/articles/'},
  {label: 'Experience', href: '/#experience'},
  {label: 'Projects', href: '/work/'},
];

export const experience = [
  {
    company: 'Meta5Team', role: 'Software Engineer',
    start: '2022-03', startLabel: 'Mar 2022', end: null, endLabel: 'Present',
    highlights: ['Modernized a multi-tenant platform with ASP.NET Core and React, and built a .NET MAUI kiosk app that handles cash payments and receipt printing.'],
  },
  {
    company: 'Freelance', role: 'Full-Stack Developer',
    start: '2021-10', startLabel: 'Oct 2021', end: '2026-03', endLabel: 'Mar 2026', durationLabel: '4 yrs 6 mos',
    highlights: ['Built a sports booking platform from the Vue.js interface to the reservation logic and database.'],
  },
  {
    company: 'SPD Computing', role: 'Full-Stack Developer · Part-time',
    start: '2019-10', startLabel: 'Oct 2019', end: '2021-05', endLabel: 'May 2021',
    highlights: ['Helped automate reporting and document printing for bank branches.'],
  },
];

export const selectedWork = [
  {
    id: 'marketagent',
    title: 'MarketAgent',
    category: 'Market intelligence · Python & AI',
    summary: 'Groups duplicate headlines, organizes news by company and publishes daily AI briefings using Finnhub and OpenAI.',
    href: 'https://mitko.mk/MarketAgent/',
  },
  {
    id: 'imenologija',
    title: 'Imenologija.mk',
    category: 'In development · 2026–present',
    summary: 'A Macedonian names encyclopedia with linked sources and an editorial workflow. Built with Next.js, Payload CMS and PostgreSQL.',
  },
  {
    id: 'whowinselections',
    title: 'WhoWinSelections.com',
    category: 'Past project · Feb–Nov 2024',
    summary: 'Built and operated an election news aggregator with article categorization and Nginx caching. Owned the infrastructure, monetization and traffic acquisition.',
  },
];

export {articles} from './articles.mjs';
