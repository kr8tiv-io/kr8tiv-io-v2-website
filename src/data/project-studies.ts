type ProjectLink = { label: string; href: string };
type ProjectImage = { file: string; alt: string; width: number; height: number };

type ProjectStudy = {
  slug: string;
  name: string;
  title: string;
  category: string;
  status: string;
  scope: string;
  published?: string;
  description: string;
  metaDescription?: string;
  caption: string;
  sections: { title: string; text: string }[];
  cover?: ProjectImage;
  detail?: ProjectImage;
  gallery?: (ProjectImage & { caption: string })[];
  destination?: ProjectLink;
  related: ProjectLink[];
};

export const projectStudies: ProjectStudy[] = [
  {
    slug: '2240-speed-shop',
    name: '2240 Speed Shop',
    title: '2240 Speed Shop Website Design',
    category: 'Automotive web design',
    status: 'Live website',
    scope: 'Automotive website design, workshop art direction, restoration service pages and project inquiries.',
    description: 'KR8TIV built a website for an east Edmonton restoration shop that lets the cars do the talking and gives owners a clear way to start a build.',
    caption: 'The live homepage puts the workshop and the cars in the foreground.',
    sections: [
      { title: 'The garage is the first impression.', text: 'A classic-car owner brings more than a vehicle into the shop. They bring years of decisions, unfinished work and a budget that may have already changed twice. We put the shop imagery up front so someone deciding whom to trust can see the kind of work Terry Harmider’s crew takes on and get a feel for the place before making a call.' },
      { title: 'Give each build a way in.', text: 'A full restoration, a modern engine swap and a project stalled halfway through all start with different questions. We separated the build paths so a visitor can find the right work and send the shop enough information for a useful first conversation. People looking for the workshop itself can go straight to the Edmonton contact page.' }
    ],
    destination: { label: 'Visit 2240 Speed Shop', href: 'https://2240speedshop.com/' },
    related: [
      { label: 'Edmonton web design', href: '/services/web-design-edmonton/' },
      { label: 'PrimeTime Contractors website', href: '/work/primetime-contractors/' }
    ]
  },
  {
    slug: 'primetime-contractors',
    name: 'PrimeTime Contractors',
    title: 'PrimeTime Contractors Branding & Website',
    category: 'Industrial brand identity and web design',
    status: 'Live website and print design',
    scope: 'Logo and visual identity, industrial contractor website, business cards, letterhead and email signature.',
    description: 'A brand identity and website for Ramzi Adam’s Alberta scaffolding company, built around a wordmark with a detail straight off the job site.',
    caption: 'Scaffolding and the Alberta landscape set the tone for PrimeTime’s website.',
    sections: [
      { title: 'The wordmark started on a scaffold.', text: 'Matt and Ramzi Adam used to work scaffold together. When Ramzi started PrimeTime, we borrowed a detail both of them would recognize: the clamps that join the scaffold. The dots on the i’s take that shape. The result is a wordmark you can use small on paperwork and recognize at a glance on a truck door.' },
      { title: 'Carry the same brand from print to the bid.', text: 'The fogged-in website takes its visual cues from scaffold and weather protection. Buying teams can quickly find industrial access, shoring, shrink-wrap and rolling towers. We carried the identity into the business card, letterhead and email signature so the first conversation and the follow-up feel like they came from the same company.' }
    ],
    detail: { file: 'primetime-card.webp', alt: 'PrimeTime business card with a wrapped scaffold front and dark silver-foil reverse', width: 1600, height: 1000 },
    destination: { label: 'Visit PrimeTime Contractors', href: 'https://primetime.contractors/' },
    related: [
      { label: 'See the PrimeTime business card', href: '/work/primetime-contractors-card/' },
      { label: 'Brand identity design', href: '/services/branding/' },
      { label: 'Contractor websites in Alberta', href: '/blog/contractor-website-alberta/' }
    ]
  },
  {
    slug: 'aurora-ventures',
    name: 'Aurora Ventures',
    title: 'Aurora Ventures Website & Art Direction',
    category: 'Venture studio website',
    status: 'Live studio project',
    scope: 'Venture studio positioning, web design, motion and digital art direction.',
    description: 'A cinematic web identity for Aurora Ventures, a blockchain venture studio with a portfolio of its own projects and a practice that works with founders.',
    caption: 'The Aurora wordmark and cold light establish the venture studio’s visual language.',
    sections: [
      { title: 'Explain the studio first.', text: 'A venture studio makes several things at once, and a first-time visitor needs to understand what connects them. The site introduces Aurora’s role and then makes room for the ventures it builds and the work it does with founders. Those two paths share a visual language and have a distinct purpose.' },
      { title: 'Build the atmosphere out of light.', text: 'We used a midnight ground, frosted surfaces, reflected metal and green-blue light. The movement takes cues from an aurora and gives the sections a deliberate pace. The studio’s proposition stays in the page copy, where a founder can read it without following every transition.' }
    ],
    destination: { label: 'Visit Aurora Ventures', href: 'https://auroraventures.agency/' },
    related: [
      { label: 'Edmonton web design', href: '/services/web-design-edmonton/' },
      { label: 'Motion and 3D', href: '/services/motion-3d-edmonton/' }
    ]
  },
  {
    slug: 'evolve-apparel',
    name: 'EVOLVE Apparel',
    title: 'EVOLVE Apparel Ecommerce & Brand Design',
    category: 'Outdoor apparel ecommerce',
    status: 'Live studio project',
    description: 'A standalone online shop and Canadian field journal for EVOLVE Apparel, a Western Canadian outdoor label with made-to-order clothing.',
    scope: 'Outdoor apparel brand, ecommerce storefront, product pages and a Canadian travel journal.',
    caption: 'The EVOLVE storefront opens with the Western Canadian landscape that shaped the brand.',
    sections: [
      { title: 'Start with a place people recognize.', text: 'The line runs from prairie to peaks and boreal forest to coast. The storefront pairs that idea with a dark palette, a silver wordmark and a flash of aurora green. Pieces like the Believer tee give the label its own personality. The product details and size choices stay practical, even when Bigfoot is in the picture.' },
      { title: 'Give people another reason to come back.', text: 'The shop sells made-to-order tees, hoodies and caps. It also has a Journal for people looking for a Canadian trip idea or trying to figure out what to pack. Those guides give people a reason to remember EVOLVE after the weekend is planned.' }
    ],
    detail: { file: 'evolve-apparel-shop.webp', alt: 'EVOLVE Apparel shop grid with outdoor clothing arranged in product cards', width: 1440, height: 1300 },
    destination: { label: 'Visit the EVOLVE Apparel shop', href: 'https://evolveapparel.shop/' },
    related: [
      { label: 'Ecommerce website design', href: '/services/ecommerce-website-edmonton/' },
      { label: 'What it costs to build an online store', href: '/blog/online-store-cost-edmonton/' },
      { label: 'Evolve Eco Blasting case study', href: '/blog/evolve-eco-blasting-case-study/' }
    ]
  },
  {
    slug: 'final-finish-epoxy',
    name: 'Final Finish Epoxy',
    title: 'Final Finish Epoxy Branding & Website Preview',
    category: 'Brand system, print and website',
    status: 'Staging project',
    scope: 'Brand kit, business-card concepts, flooring website and motion-led material studies.',
    description: 'A website rebuild and brand system for an Edmonton floor-coating company, designed to show what a finished floor looks like before a customer asks for a quote.',
    metaDescription: 'A website rebuild and brand system for an Edmonton floor-coating company, built to show the finished floor before anyone asks for a quote.',
    caption: 'The KR8TIV staging build leads with the coating itself and a visible quote path.',
    sections: [
      { title: 'Make the finish easy to judge.', text: 'Epoxy changes with the flake, the light and the room it’s in. For the staging build we paired close-up footage and finish studies with before-and-after project photography. The sequence gives someone looking at a garage or workshop floor a feel for how the surface reads at room scale, with service details and a quote route alongside it.' },
      { title: 'Build the system around the mark.', text: 'We used the company’s existing logo as the anchor and developed a cobalt, bronze and paper palette around it. The colours and material references carry into the brand kit and business-card concepts. The card explorations use real coating palettes so the print design relates to the product a customer will see underfoot.' }
    ],
    detail: { file: 'final-finish-epoxy-acts.webp', alt: 'Staging layouts for Final Finish Epoxy showing the website’s floor films and material sections', width: 1440, height: 923 },
    related: [
      { label: 'Brand identity design', href: '/services/branding/' },
      { label: 'Print and signage design', href: '/services/print-signage-design/' },
      { label: 'Edmonton web design', href: '/services/web-design-edmonton/' }
    ]
  },
  {
    slug: 'tina-campbell-photography',
    name: 'Tina Campbell Photography',
    title: 'Tina Campbell Photography Portfolio Design',
    category: 'Photography portfolio and motion',
    status: 'Staging demo',
    scope: 'Photography portfolio design, runway and editorial galleries, motion, and shoot inquiry flow.',
    description: 'A fashion, runway and portrait photography portfolio for Tina Campbell, with editorial pacing, a film-strip archive and the Edmonton skyline in the story.',
    caption: 'The opening pairs Tina’s moving red gown with a magazine-style masthead. Photography by Tina Campbell.',
    cover: {
      file: 'tina-site-cover.webp',
      alt: 'Tina Campbell Photography homepage with a model in a red gown on a teal truck above the large serif masthead',
      width: 1440,
      height: 900
    },
    gallery: [
      {
        file: 'tina-site-red-in-snow.webp',
        alt: 'Red in Snow feature with a black serif title beside a framed crimson portrait',
        width: 1440,
        height: 900,
        caption: 'The dark opening gives way to a white editorial spread that frames Red in Snow like a print.'
      },
      {
        file: 'tina-site-contact-sheet.webp',
        alt: 'Work page with category filters, a frame count and a red loupe over a black-and-white contact sheet',
        width: 1440,
        height: 900,
        caption: 'The Work archive borrows from a photographic contact sheet, with category filters and a red loupe.'
      },
      {
        file: 'tina-site-runway.webp',
        alt: 'Runway gallery with three fashion photographs and a red film-strip progress line',
        width: 1440,
        height: 900,
        caption: 'A horizontal film strip carries the runway photographs, with a red line marking progress.'
      }
    ],
    sections: [
      { title: 'Lead with the work Tina wants to be hired for.', text: 'Tina’s runway and editorial photography set the direction. We opened with her red-gown work and built the portfolio around the change of pace you get turning from a cover into a magazine spread. Runway and editorial have clear routes, alongside portraits and the rest of her photography.' },
      { title: 'Give motion a job.', text: 'Film-strip transitions carry visitors from the opening to the archive. The individual series have their own pages for a closer look, with a clear route to inquire about a shoot. When motion is reduced, the photographs still carry the story.' }
    ],
    destination: { label: 'Open the staging demo', href: 'https://lightsteelblue-lark-427091.hostingersite.com/' },
    related: [
      { label: 'Edmonton web design', href: '/services/web-design-edmonton/' },
      { label: 'Motion and 3D', href: '/services/motion-3d-edmonton/' }
    ]
  },
  {
    slug: 'aura-homes',
    name: 'Aura Homes',
    title: 'Aura Homes Concept Design, Renders & Branding',
    category: 'Creative concept, visual identity and website',
    status: 'Studio concept',
    published: '2026-12-11',
    description: 'An imaginative brand for rooms close to nature. KR8TIV developed the Aura Homes concepts, architectural renders, brand kit, copy and website.',
    scope: 'Creative concept design, architectural rendering, art direction, visual identity, brand kit, brand language and website.',
    caption: 'An exterior concept render of an Aura room set low in a meadow.',
    sections: [
      { title: 'Design the room from the outside in.', text: 'Aura started with the idea of adding one finished room to land someone already has. We made a series of architectural renders so people could picture it from the field, from the doorway and from a seat inside. The smoked exterior sits back in the landscape. Oak and warm light pull you in. The sequence lets someone imagine using the room before they get to the specifications.' },
      { title: 'A quiet identity with a little mischief.', text: 'The brand kit pairs the triangular mark with obsidian, alabaster and bronze. We wrote the language around a simple idea: one beautiful room at a time. The website carries that voice from the first scene into the room collection and the waitlist. This is a creative concept and brand study. The images show how the spaces were envisioned.' }
    ],
    detail: { file: 'aura-homes-interior.webp', alt: 'Aura Homes interior concept render showing warm oak and an open view of the meadow', width: 1440, height: 900 },
    destination: { label: 'Visit Aura Homes', href: 'https://aurahomes.fun/' },
    related: [
      { label: 'Brand identity design', href: '/services/branding/' },
      { label: 'Motion and 3D', href: '/services/motion-3d-edmonton/' },
      { label: 'Edmonton web design', href: '/services/web-design-edmonton/' }
    ]
  }
];
