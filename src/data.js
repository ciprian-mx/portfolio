/* Everything about me that more than one file needs. */

export const ME = {
  name: 'Ciprian-Minodor Mitoceanu',
  short: 'Ciprian',
  email: 'ciprian-minodor.mitoceanu@s.unibuc.ro',
  github: 'https://github.com/ciprian-mx',
  linkedin: 'https://www.linkedin.com/in/ciprian-mitoceanu-187aaa22a/',
  resume: './Resume_Mitoceanu_Ciprian_Minodor.pdf',
};

/* spread index -> section name (the HUD shows it, the tabs jump to it) */
export const SECTIONS = [
  { spread: 0, label: 'Cover' },
  { spread: 1, label: 'Start here' },
  { spread: 2, label: 'About', tab: '#f2726f' },
  { spread: 3, label: 'Education', tab: '#ffd23f' },
  { spread: 4, label: 'Research', tab: '#3e4ce0', ink: '#fff' },
  { spread: 5, label: 'Experience', tab: '#3f8f5c', ink: '#fff' },
  { spread: 6, label: 'Agency', tab: '#ff9ec7' },
  { spread: 7, label: 'Projects', tab: '#ff8a3d' },
  { spread: 8, label: 'Toolbox', tab: '#4fc1bb' },
  { spread: 9, label: 'Life', tab: '#b9a2ff' },
  { spread: 10, label: 'Websites', tab: '#86c8ff' },
  { spread: 11, label: 'Contact', tab: '#e2463b', ink: '#fff' },
];

export function sectionOf(spread) {
  let s = SECTIONS[0];
  for (const x of SECTIONS) if (x.spread <= spread) s = x;
  return s;
}

/* the agency's postcards */
export const SITES = [
  {
    slug: 'therapydent',
    url: 'https://therapydent.ro/',
    host: 'therapydent.ro',
    name: 'Therapy Dent',
    kind: 'Dental clinic · Bucharest',
    color: '#4fb3a9',
    text: 'A dental clinic in Bucharest that treats dental anxiety with guided meditation before the drill comes out. Bilingual, Romanian and English.',
    quip: 'The only website I’ve built that lowers your heart rate.',
  },
  {
    slug: 'evrika',
    url: 'https://scoala-evrika.ro/',
    host: 'scoala-evrika.ro',
    name: 'Școala Evrika',
    kind: 'Private school · two campuses',
    color: '#f2a03d',
    text: 'A private school with two campuses: admissions, fees, events and booking a visit, all for parents who have exactly four minutes.',
    quip: 'Named after the most famous bath in history.',
  },
  {
    slug: 'ionmarin',
    url: 'https://ionmarin.ro/',
    host: 'ionmarin.ro',
    name: 'Ion Marin',
    kind: 'Conductor · official site',
    color: '#c9a45c',
    text: 'The website of conductor Ion Marin: dark, quiet and elegant, like a concert hall two seconds before the first note.',
    quip: 'Built pianissimo, launched fortissimo.',
  },
  {
    slug: 'pasiprinlume',
    url: 'https://pasiprinlume.org/',
    host: 'pasiprinlume.org',
    name: 'Pași prin lume',
    kind: 'NGO · Botoșani county',
    color: '#5b8def',
    text: '“Steps through the world”: a civic and educational NGO from Botoșani county, with projects, volunteers and a lot of good news.',
    quip: 'Small steps, big impact, responsive on every screen.',
  },
  {
    slug: 'seasunandfun',
    url: 'https://seasunandfun.com/',
    host: 'seasunandfun.com',
    name: 'Sea, Sun & Fun',
    kind: 'Holiday homes · Spain & Lithuania',
    color: '#ff8a5b',
    text: 'Family holiday homes in Las Lagunas, Spain, and in Palanga and Šventoji, Lithuania. Two seas, one booking flow.',
    quip: 'The only project where QA meant looking at beach photos.',
  },
  {
    slug: 'author',
    url: 'https://ciprian-mitoceanu.com/',
    host: 'ciprian-mitoceanu.com',
    name: 'Ciprian Mitoceanu',
    kind: 'Author · thrillers, horror & satire',
    color: '#8c2f39',
    text: 'The site of Ciprian Mitoceanu, a Romanian author of thrillers, horror and satire. Same name as me, different person. Yes, really.',
    quip: 'No, I didn’t write the horror novels. My code is scary enough.',
  },
  {
    slug: 'enkidu',
    url: 'https://enkidumedia.com/',
    host: 'enkidumedia.com',
    name: 'Enkidu Media',
    kind: 'My agency · our own site',
    color: '#6d5dfc',
    text: 'The agency’s own website. After years of building everybody else’s, we finally built ours. Yes, that is a planet.',
    quip: 'The cobbler’s children finally got shoes.',
  },
  {
    slug: 'vremevet',
    url: 'https://www.farmacieveterinara.vremevet.ro/',
    host: 'farmacieveterinara.vremevet.ro',
    name: 'Vremevet',
    kind: 'Vet pharmacy & pet shop',
    color: '#3f9b5c',
    text: 'An online veterinary pharmacy and pet shop: thousands of products, filters that actually filter, and a checkout that works.',
    quip: 'Gus did the user testing. He approved of the seeds aisle.',
  },
];
