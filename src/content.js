const live = s => `https://${s}.vercel.app`;
const code = s => `https://github.com/abdullahasghar966/${s}`;

export const PROJECTS = [
  { id: 'lamplighter', name: 'The Last Lamplighter', alt: 'A lamplighter with a staff looking over a mountain village',
    text: 'An open-world fantasy adventure that runs in a browser tab. Five story chapters, eight side quests, and physics for cloth, hair and objects. Every shape, texture and sound is made in code.',
    tools: 'JavaScript, WebGL', live: live('the-last-lamplighter-snowy'), action: 'Play it', code: code('the-last-lamplighter'), kite: ['#c2154f', '#f2a31b', '#fff4dc'], pattern: 'moon' },
  { id: 'apex', name: 'Double Apex', alt: 'A racing car on a track painted across a basketball court',
    text: 'Draw one line. A Formula 1 car drives it, then a basketball flies it, because a racing line and a jump shot turn out to be the same curve. The car, crowd and sounds are built from scratch.',
    tools: 'TypeScript, Three.js', live: live('double-apex'), action: 'Play it', code: code('double-apex'), kite: ['#17539b', '#fff4dc', '#e2442b'], pattern: 'chevron' },
  { id: 'antikythera', name: 'Antikythera Machine', alt: 'A corroded lump of bronze on the sea floor',
    text: 'A working model of the ancient Greek astronomical computer, driven by its real tooth counts. Checked against NASA’s catalogue, all 84 of its eclipse dates land on the right day.',
    tools: 'JavaScript, Three.js', live: live('antikythera-machine'), action: 'Turn the crank', code: code('antikythera-machine'), kite: ['#12745a', '#f2a31b', '#fff4dc'], pattern: 'eye' },
  { id: 'shatter', name: 'Shatter Router', alt: 'The Shatter Router site with the headline Break the page',
    text: 'Page transitions that break the page like glass, from the point you clicked. Sixteen effects and seven materials, for plain JavaScript, React and Next.js.',
    tools: 'TypeScript, WebGL2', live: live('shatter-router'), action: 'Break the page', code: code('shatter-router'), kite: ['#e2442b', '#fff4dc', '#1b2a2b'], pattern: 'split' },
  { id: 'sunfizz', name: 'Sunfizz', alt: 'The Sunfizz storefront with an orange drinks can',
    text: 'A Shopify Hydrogen storefront for a fizzy drink. The can is a 3D model, pages pour into each other, the cart animates, and there is a small game hiding in the footer.',
    tools: 'Hydrogen, React Three Fiber, GSAP', live: live('sunfizz-six'), action: 'Visit the shop', code: code('sunfizz-storefront'), kite: ['#f2a31b', '#c2154f', '#fff4dc'], pattern: 'stripes' },
  { id: 'awaaz', name: 'Awaaz Hisaab', alt: 'A chat where a shopkeeper records sales by message',
    text: 'A shopkeeper sends a WhatsApp voice note in Urdu, Punjabi, Pashto or Sindhi. The sale goes into a double-entry ledger, and the reply comes back in the same language.',
    tools: 'Node.js, SQLite, Claude', live: live('awaaz-hisaab'), action: 'Try the simulator', code: code('awaaz-hisaab'), kite: ['#fff4dc', '#12745a', '#c2154f'], pattern: 'check' }
];

export const MORE = [
  { id: 'nexus', name: 'Nexus Market', text: 'A marketplace with customer, vendor and admin roles, and stock that updates live.', live: live('nexus-market-pi') },
  { id: 'cui', name: 'CUI Connect', text: 'Chat, timetable, attendance and exams for a university. It can take a minute to wake up.', live: 'https://cui-connect.onrender.com' },
  { id: 'rubato', name: 'Rubato', text: 'Perform a motion by hand, then export it as an easing curve.', live: live('rubato-iota') },
  { id: 'wrapped', name: 'Life Wrapped', text: 'Your streaming history as animated stories. Nothing leaves your device.', live: live('life-wrapped-jgpl') },
  { id: 'lawn', name: 'Lawn Defense 3D', text: 'A lane defense game with 16 plants, 10 zombies and 11 levels.', live: live('lawndefense3d') },
  { id: 'doodle', name: 'DoodleBooth', text: 'A webcam photobooth that turns you into pixel art stickers.', live: live('doodle-booth-pixel-sticker-maker') },
  { id: 'healthcast', name: 'HealthCast', text: 'Client work: a marketing site for a healthcare company.', live: live('healthcast-website') },
  { id: 'gold', name: 'XAUUSD Terminal', text: 'Eleven years of gold prices in eight interactive charts.', live: live('xauusd-gold-terminal-alpha') }
];

export const TOOLS = [
  ['Interface', 'React, Next.js, TypeScript, Tailwind CSS'],
  ['Motion and 3D', 'Three.js, React Three Fiber, WebGL, GSAP, Framer Motion'],
  ['Server and data', 'Node.js, Fastify, PostgreSQL, MongoDB, Firebase'],
  ['AI', 'Claude, OpenAI, Groq, Tool use, MCP, RAG'],
  ['Testing', 'Vitest, Playwright, GitHub Actions']
];

export const NOW = [
  ['2026 to 2027', 'CephMate', 'My final year project. It finds 29 landmarks on a skull X-ray and works out the measurements an orthodontist needs. I own the web client and the layer that explains what the model saw.'],
  ['2024 to now', 'Synapse', 'My own AI agent platform. It browses, runs code and works with GitHub, and streams its reasoning while it does.'],
  ['2024 to now', 'Freelance', 'Full-stack work for clients, from first requirements to launch.'],
  ['2023 to now', 'IEEE student member', 'Workshops and hackathons with the Islamabad section.'],
  ['Expected 2027', 'BS Computer Science', 'COMSATS University Islamabad.']
];

export const EMAIL = import.meta.env.VITE_CONTACT_EMAIL || '';
export const GITHUB = 'https://github.com/abdullahasghar966';
export const LINKEDIN = 'https://linkedin.com/in/abdullah-asghar6767/';
