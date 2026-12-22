/* Everything about me that more than one file needs. */

export const ME = {
  name: 'Ciprian-Minodor Mitoceanu',
  short: 'Ciprian',
  email: 'ciprian-minodor.mitoceanu@s.unibuc.ro',
  github: 'https://github.com/ciprian-mx',
  linkedin: 'https://www.linkedin.com/in/ciprian-mitoceanu-187aaa22a/',
  resume: './Resume_Mitoceanu_Ciprian_Minodor.pdf',
};

/* spread index -> section (the bookmarks, the contents page and the pager all read this list).
   `tone` runs from racing green to navy, so the edge of the notebook reads as one set of cloth tabs. */
export const SECTIONS = [
  { spread: 0, label: 'Cover' },
  { spread: 1, label: 'Start here', about: 'Contents, and one paper crane' },
  { spread: 2, label: 'About', tone: '#24523f', about: 'Who is this, and is he legal tender?' },
  { spread: 3, label: 'Education', tone: '#234e43', about: 'Olympiads, a perfect ten, a small podium' },
  { spread: 4, label: 'Research', tone: '#224a48', about: 'Catching a liar with a 4B model' },
  { spread: 5, label: 'Experience', tone: '#21464c', about: 'Smaller models, bigger questions' },
  { spread: 6, label: 'Agency', tone: '#20424f', about: 'Founder at sixteen, forty projects later' },
  { spread: 7, label: 'Projects', tone: '#1f3d52', about: 'VerbaScore and Synthetix Alpha' },
  { spread: 8, label: 'Toolbox', tone: '#1e3854', about: 'Side builds and sharp instruments' },
  { spread: 9, label: 'Life', tone: '#1d3354', about: 'Gus, risotto and what comes next' },
  { spread: 10, label: 'Websites', tone: '#1c2e52', about: 'Eight postcards from the web' },
  { spread: 11, label: 'Contact', tone: '#1b294e', about: 'Say hello, then hunt for easter eggs' },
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
    kind: 'Dental clinic, Bucharest',
    color: '#1f6a63',
    text: 'A dental clinic in Bucharest that treats dental anxiety with guided meditation before the drill comes out. Bilingual, Romanian and English.',
    quip: 'The only website I’ve built that lowers your heart rate.',
  },
  {
    slug: 'evrika',
    url: 'https://scoala-evrika.ro/',
    host: 'scoala-evrika.ro',
    name: 'Școala Evrika',
    kind: 'Private school, two campuses',
    color: '#9a6a1f',
    text: 'A private school with two campuses: admissions, fees, events and booking a visit, all for parents who have exactly four minutes.',
    quip: 'Named after the most famous bath in history.',
  },
  {
    slug: 'ionmarin',
    url: 'https://ionmarin.ro/',
    host: 'ionmarin.ro',
    name: 'Ion Marin',
    kind: 'Conductor, official site',
    color: '#3a3f4a',
    text: 'The website of conductor Ion Marin: dark, quiet and elegant, like a concert hall two seconds before the first note.',
    quip: 'Built pianissimo, launched fortissimo.',
  },
  {
    slug: 'pasiprinlume',
    url: 'https://pasiprinlume.org/',
    host: 'pasiprinlume.org',
    name: 'Pași prin lume',
    kind: 'NGO, Botoșani county',
    color: '#2a4f86',
    text: '“Steps through the world”: a civic and educational NGO from Botoșani county, with projects, volunteers and a lot of good news.',
    quip: 'Small steps, big impact, responsive on every screen.',
  },
  {
    slug: 'seasunandfun',
    url: 'https://seasunandfun.com/',
    host: 'seasunandfun.com',
    name: 'Sea, Sun & Fun',
    kind: 'Holiday homes, Spain and Lithuania',
    color: '#9c4a34',
    text: 'Family holiday homes in Las Lagunas, Spain, and in Palanga and Šventoji, Lithuania. Two seas, one booking flow.',
    quip: 'The only project where QA meant looking at beach photos.',
  },
  {
    slug: 'author',
    url: 'https://ciprian-mitoceanu.com/',
    host: 'ciprian-mitoceanu.com',
    name: 'Ciprian Mitoceanu',
    kind: 'Author of thrillers, horror and satire',
    color: '#7a2630',
    text: 'The site of Ciprian Mitoceanu, a Romanian author of thrillers, horror and satire. Same name as me, different person. Yes, really.',
    quip: 'No, I didn’t write the horror novels. My code is scary enough.',
  },
  {
    slug: 'enkidu',
    url: 'https://enkidumedia.com/',
    host: 'enkidumedia.com',
    name: 'Enkidu Media',
    kind: 'My agency, our own site',
    color: '#3d3a78',
    text: 'The agency’s own website. After years of building everybody else’s, we finally built ours. Yes, that is a planet.',
    quip: 'The cobbler’s children finally got shoes.',
  },
  {
    slug: 'vremevet',
    url: 'https://www.farmacieveterinara.vremevet.ro/',
    host: 'farmacieveterinara.vremevet.ro',
    name: 'Vremevet',
    kind: 'Vet pharmacy and pet shop',
    color: '#2c6a45',
    text: 'An online veterinary pharmacy and pet shop: thousands of products, filters that actually filter, and a checkout that works.',
    quip: 'Gus did the user testing. He approved of the seeds aisle.',
  },
];
