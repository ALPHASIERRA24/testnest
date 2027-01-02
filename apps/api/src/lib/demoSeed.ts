import type {
  AgeGroup,
  DisappointmentLevel,
  IdeaStage,
  IdeaStatus,
  IdeaTrack,
  IdeaVisibility,
  LifeStage,
  PayBand,
  PayMode,
  PrismaClient,
  ProblemArea,
  Profession,
  PrototypeType,
  ReactionValue,
  ReputationTier,
  Sector,
} from '@prisma/client';
import { CREDITS } from '@testnest/shared';
import { computeReviewContentHash } from '../modules/feedback/quality.js';
import { MATCH_THRESHOLD, scoreMatch } from '../modules/matching/scoreMatch.js';

interface DemoFounderSpec {
  email: string;
  username: string;
  name: string;
  isDemo: boolean;
  city: string;
  state: string;
  ageGroup: AgeGroup;
  profession: Profession;
  lifeStage: LifeStage;
  interests: Sector[];
  problems: ProblemArea[];
  bio: string;
  company: string;
  reputation: number;
  tier: ReputationTier;
}

interface DemoTesterSpec {
  email: string;
  username: string;
  name: string;
  isDemo: boolean;
  city: string;
  state: string;
  ageGroup: AgeGroup;
  profession: Profession;
  lifeStage: LifeStage;
  interests: Sector[];
  problems: ProblemArea[];
  bio: string;
  reputation: number;
  tier: ReputationTier;
}

interface DemoIdeaSpec {
  id: string;
  founderUsername: string;
  title: string;
  pitch: string;
  problem: string;
  howItWorks: string;
  category: Sector;
  stage: IdeaStage;
  track: IdeaTrack;
  durationDays: number;
  prototypeType: PrototypeType | null;
  prototypeUrl: string | null;
  visibility: IdeaVisibility;
  status: IdeaStatus;
  payMode: PayMode;
  targetProfessions: Profession[];
  targetInterests: Sector[];
  targetProblems: ProblemArea[];
  targetCities: string[];
  pmfProfile: 'HIGH' | 'LOW' | 'MEDIUM';
  reviewCount: number;
  withCheckIns: boolean;
  withAiSummary?: boolean;
}

const DEMO_FOUNDERS: DemoFounderSpec[] = [
  {
    email: 'demo_founder@demo.testnest.local',
    username: 'demo_founder',
    name: 'Aarav Mehta (Demo Founder)',
    isDemo: true,
    city: 'Bengaluru',
    state: 'Karnataka',
    ageGroup: 'AGE_25_34',
    profession: 'BUSINESS_SALES',
    lifeStage: 'BUSINESS_OWNER',
    interests: ['FINTECH', 'AI_ML', 'SAAS', 'EDTECH'],
    problems: ['STARTING_BUSINESS', 'PRODUCTIVITY', 'SAVING_MONEY'],
    bio: 'Demo founder validating Indian fintech and B2B workflows before writing scale code.',
    company: 'TestNest Demo Labs',
    reputation: 92,
    tier: 'TOP',
  },
  {
    email: 'demo.ananya@demo.testnest.local',
    username: 'ananya_kisan',
    name: 'Ananya Deshmukh',
    isDemo: false,
    city: 'Pune',
    state: 'Maharashtra',
    ageGroup: 'AGE_25_34',
    profession: 'SELF_EMPLOYED',
    lifeStage: 'BUSINESS_OWNER',
    interests: ['AGRITECH', 'LOGISTICS', 'FINTECH'],
    problems: ['STARTING_BUSINESS', 'FOOD'],
    bio: 'Building mandi-to-city cold logistics for Maharashtra farmers.',
    company: 'KisanLink Technologies',
    reputation: 78,
    tier: 'TRUSTED',
  },
  {
    email: 'demo.vikram@demo.testnest.local',
    username: 'vikram_healthtech',
    name: 'Vikram Iyer',
    isDemo: false,
    city: 'Chennai',
    state: 'Tamil Nadu',
    ageGroup: 'AGE_35_44',
    profession: 'HEALTHCARE',
    lifeStage: 'WORKING_PROFESSIONAL',
    interests: ['HEALTHTECH', 'AI_ML', 'FITNESS_WELLNESS'],
    problems: ['HEALTH_FITNESS', 'MENTAL_WELLBEING'],
    bio: 'Clinical workflow builder focused on vernacular outpatient follow-ups.',
    company: 'VaidyaCare AI',
    reputation: 84,
    tier: 'TOP',
  },
  {
    email: 'demo.kavya@demo.testnest.local',
    username: 'kavya_d2c',
    name: 'Kavya Agarwal',
    isDemo: false,
    city: 'Jaipur',
    state: 'Rajasthan',
    ageGroup: 'AGE_25_34',
    profession: 'DESIGN_CREATIVE',
    lifeStage: 'BUSINESS_OWNER',
    interests: ['D2C', 'FOOD_BEVERAGE', 'SUSTAINABILITY'],
    problems: ['FOOD', 'SHOPPING'],
    bio: 'Packaging clean-label millet snacks with regional traceability.',
    company: 'DesiGrain Co.',
    reputation: 68,
    tier: 'TRUSTED',
  },
  {
    email: 'demo.rohan@demo.testnest.local',
    username: 'rohan_proptech',
    name: 'Rohan Malhotra',
    isDemo: false,
    city: 'Gurugram',
    state: 'Haryana',
    ageGroup: 'AGE_25_34',
    profession: 'SOFTWARE_IT',
    lifeStage: 'WORKING_PROFESSIONAL',
    interests: ['REAL_ESTATE', 'FINTECH', 'SAAS'],
    problems: ['HOME_LIVING', 'SAFETY', 'SAVING_MONEY'],
    bio: 'Simplifying PG deposits and tenant verification across NCR and Bengaluru.',
    company: 'RentSure India',
    reputation: 61,
    tier: 'TRUSTED',
  },
  {
    email: 'demo.meera@demo.testnest.local',
    username: 'meera_edtech',
    name: 'Meera Krishnan',
    isDemo: false,
    city: 'Kochi',
    state: 'Kerala',
    ageGroup: 'AGE_35_44',
    profession: 'EDUCATION',
    lifeStage: 'PARENT',
    interests: ['EDTECH', 'AI_ML', 'SOCIAL'],
    problems: ['LEARNING', 'PARENTING'],
    bio: 'Designing low-bandwidth STEM labs for tier-2 and tier-3 schools.',
    company: 'VidyaSpark',
    reputation: 73,
    tier: 'TRUSTED',
  },
  {
    email: 'demo.arjun@demo.testnest.local',
    username: 'arjun_mobility',
    name: 'Arjun Sengupta',
    isDemo: false,
    city: 'Kolkata',
    state: 'West Bengal',
    ageGroup: 'AGE_25_34',
    profession: 'SOFTWARE_IT',
    lifeStage: 'EARLY_CAREER',
    interests: ['SUSTAINABILITY', 'TRAVEL', 'LOGISTICS'],
    problems: ['TRAVEL', 'SAVING_MONEY'],
    bio: 'Helping 2-wheeler EV riders spot live working chargers without range anxiety.',
    company: 'VoltPin',
    reputation: 54,
    tier: 'TRUSTED',
  },
  {
    email: 'demo.sneha@demo.testnest.local',
    username: 'sneha_finops',
    name: 'Sneha Patel',
    isDemo: false,
    city: 'Ahmedabad',
    state: 'Gujarat',
    ageGroup: 'AGE_25_34',
    profession: 'FINANCE',
    lifeStage: 'WORKING_PROFESSIONAL',
    interests: ['FINTECH', 'SAAS', 'OTHER'],
    problems: ['STARTING_BUSINESS', 'SAVING_MONEY'],
    bio: 'Automating GST reconciliation and TDS reminders for Indian solo freelancers.',
    company: 'TaxMitra',
    reputation: 79,
    tier: 'TRUSTED',
  },
  {
    email: 'demo.siddharth@demo.testnest.local',
    username: 'siddharth_cloud',
    name: 'Siddharth Verma',
    isDemo: false,
    city: 'Hyderabad',
    state: 'Telangana',
    ageGroup: 'AGE_25_34',
    profession: 'SOFTWARE_IT',
    lifeStage: 'BUSINESS_OWNER',
    interests: ['SAAS', 'AI_ML', 'LOGISTICS'],
    problems: ['PRODUCTIVITY', 'CAREER_GROWTH'],
    bio: 'Shipping developer observability tools tuned for lean Indian SaaS teams.',
    company: 'PulseOps',
    reputation: 65,
    tier: 'TRUSTED',
  },
  {
    email: 'demo.nisha@demo.testnest.local',
    username: 'nisha_care',
    name: 'Nisha Bhatia',
    isDemo: false,
    city: 'Chandigarh',
    state: 'Punjab',
    ageGroup: 'AGE_35_44',
    profession: 'HEALTHCARE',
    lifeStage: 'PARENT',
    interests: ['HEALTHTECH', 'FITNESS_WELLNESS', 'SOCIAL'],
    problems: ['SAFETY', 'HEALTH_FITNESS', 'PARENTING'],
    bio: 'Helping NRI and metro families coordinate trusted elder-care visits back home.',
    company: 'CareSetu',
    reputation: 71,
    tier: 'TRUSTED',
  },
  {
    email: 'demo.karthik@demo.testnest.local',
    username: 'karthik_media',
    name: 'Karthik Reddy',
    isDemo: false,
    city: 'Bengaluru',
    state: 'Karnataka',
    ageGroup: 'AGE_18_24',
    profession: 'DESIGN_CREATIVE',
    lifeStage: 'EARLY_CAREER',
    interests: ['ENTERTAINMENT', 'SOCIAL', 'AI_ML'],
    problems: ['ENTERTAINMENT', 'CAREER_GROWTH'],
    bio: 'Building regional podcast clipping & dubbing workflows for creators.',
    company: 'SwarClip',
    reputation: 48,
    tier: 'NEW',
  },
  {
    email: 'demo.pooja@demo.testnest.local',
    username: 'pooja_foods',
    name: 'Pooja Kulkarni',
    isDemo: false,
    city: 'Mumbai',
    state: 'Maharashtra',
    ageGroup: 'AGE_25_34',
    profession: 'BUSINESS_SALES',
    lifeStage: 'WORKING_PROFESSIONAL',
    interests: ['FOOD_BEVERAGE', 'D2C', 'FITNESS_WELLNESS'],
    problems: ['FOOD', 'HEALTH_FITNESS', 'PRODUCTIVITY'],
    bio: 'Solving homestyle high-protein office tiffins for corporate parks.',
    company: 'DabbaCraft',
    reputation: 59,
    tier: 'TRUSTED',
  },
];

const TESTER_CITIES = [
  ['Mumbai', 'Maharashtra'],
  ['Bengaluru', 'Karnataka'],
  ['Pune', 'Maharashtra'],
  ['Delhi', 'Delhi'],
  ['Hyderabad', 'Telangana'],
  ['Chennai', 'Tamil Nadu'],
  ['Ahmedabad', 'Gujarat'],
  ['Jaipur', 'Rajasthan'],
  ['Kochi', 'Kerala'],
  ['Kolkata', 'West Bengal'],
  ['Indore', 'Madhya Pradesh'],
  ['Surat', 'Gujarat'],
  ['Lucknow', 'Uttar Pradesh'],
  ['Chandigarh', 'Punjab'],
  ['Nagpur', 'Maharashtra'],
] as const;

const TESTER_NAMES = [
  'Riya Nair (Demo Tester)',
  'Aditya Joshi',
  'Priya Sharma',
  'Rohan Kulkarni',
  'Snehal Patil',
  'Kunal Bansal',
  'Divya Menon',
  'Pranav Rao',
  'Tanvi Gupta',
  'Nikhil Kapoor',
  'Shruti Hegde',
  'Varun Saxena',
  'Aishwarya Iyer',
  'Harshvardhan Singh',
  'Neha Choudhary',
  'Deepak Tiwari',
  'Mansi Jain',
  'Saurabh Mishra',
  'Kritika Bose',
  'Abhishek Pandey',
  'Swati Nair',
  'Gaurav Arora',
  'Anjali Deshpande',
  'Mayank Agarwal',
  'Pallavi Gokhale',
  'Yashwant Kumar',
  'Ritika Malhotra',
  'Tushar Bhosale',
  'Simran Kaur',
  'Vivek Nambiar',
  'Komal Chauhan',
  'Raghavendra Shetty',
  'Bhavna Parekh',
  'Sandeep Yadav',
  'Ishita Sen',
  'Manish Khanna',
  'Zoya Khan',
  'Nitin Sawant',
  'Shreya Mukherjee',
  'Chirag Shah',
];

const AGE_GROUPS: AgeGroup[] = ['AGE_18_24', 'AGE_25_34', 'AGE_35_44', 'AGE_45_54', 'AGE_55_PLUS'];

const PROFESSIONS: Profession[] = [
  'SOFTWARE_IT',
  'STUDENT',
  'BUSINESS_SALES',
  'DESIGN_CREATIVE',
  'FINANCE',
  'HEALTHCARE',
  'EDUCATION',
  'SELF_EMPLOYED',
];

const LIFE_STAGES: LifeStage[] = [
  'EARLY_CAREER',
  'WORKING_PROFESSIONAL',
  'STUDENT',
  'BUSINESS_OWNER',
  'PARENT',
];

const SECTORS: Sector[] = [
  'FINTECH',
  'SAAS',
  'EDTECH',
  'HEALTHTECH',
  'AI_ML',
  'D2C',
  'FOOD_BEVERAGE',
  'AGRITECH',
  'LOGISTICS',
  'SUSTAINABILITY',
  'REAL_ESTATE',
  'TRAVEL',
  'FITNESS_WELLNESS',
  'ENTERTAINMENT',
  'SOCIAL',
];

const PROBLEMS: ProblemArea[] = [
  'SAVING_MONEY',
  'PRODUCTIVITY',
  'CAREER_GROWTH',
  'LEARNING',
  'HEALTH_FITNESS',
  'FOOD',
  'STARTING_BUSINESS',
  'HOME_LIVING',
  'TRAVEL',
  'SAFETY',
];

function buildTesterSpecs(): DemoTesterSpec[] {
  return TESTER_NAMES.map((name, idx) => {
    const isDemo = idx === 0;
    const [city, state] = isDemo
      ? ['Pune', 'Maharashtra']
      : TESTER_CITIES[idx % TESTER_CITIES.length]!;
    const interests = isDemo
      ? (['FINTECH', 'SAAS', 'EDTECH', 'HEALTHTECH', 'AI_ML', 'AGRITECH'] as Sector[])
      : [
          SECTORS[idx % SECTORS.length]!,
          SECTORS[(idx + 3) % SECTORS.length]!,
          SECTORS[(idx + 7) % SECTORS.length]!,
        ];
    const problems = isDemo
      ? ([
          'SAVING_MONEY',
          'PRODUCTIVITY',
          'CAREER_GROWTH',
          'LEARNING',
          'STARTING_BUSINESS',
        ] as ProblemArea[])
      : [
          PROBLEMS[idx % PROBLEMS.length]!,
          PROBLEMS[(idx + 2) % PROBLEMS.length]!,
          PROBLEMS[(idx + 5) % PROBLEMS.length]!,
        ];

    return {
      email: isDemo
        ? 'demo_tester@demo.testnest.local'
        : `demo.tester${idx + 1}@demo.testnest.local`,
      username: isDemo ? 'demo_tester' : `tester_in_${idx + 1}`,
      name,
      isDemo,
      city,
      state,
      ageGroup: isDemo ? 'AGE_18_24' : AGE_GROUPS[idx % AGE_GROUPS.length]!,
      profession: isDemo ? 'SOFTWARE_IT' : PROFESSIONS[idx % PROFESSIONS.length]!,
      lifeStage: isDemo ? 'EARLY_CAREER' : LIFE_STAGES[idx % LIFE_STAGES.length]!,
      interests,
      problems,
      bio: isDemo
        ? 'Demo product tester trying Indian startups and giving sharp Sean Ellis feedback.'
        : `Product enthusiast from ${city} testing early Indian consumer and SaaS tools.`,
      reputation: isDemo ? 68 : 25 + ((idx * 7) % 60),
      tier: isDemo ? 'TRUSTED' : idx % 5 === 0 ? 'TOP' : idx % 2 === 0 ? 'TRUSTED' : 'NEW',
    };
  });
}

const DEMO_IDEAS: DemoIdeaSpec[] = [
  {
    id: 'demo_idea_01',
    founderUsername: 'demo_founder',
    title: 'KhataFlow — Smart UPI Flatmate & Maid Expense Circles',
    pitch:
      'Auto-split recurring UPI rent, cook salaries, and Wi-Fi bills across shared Indian flats without awkward WhatsApp nudges.',
    problem:
      'Shared flatmates spend 45 minutes every month screenshotting GPay receipts and chasing delayed payments in cluttered WhatsApp groups.',
    howItWorks:
      'Create a flat circle once, link monthly recurring bills, and send one-tap UPI deep links to flatmates on the 1st of every month.',
    category: 'FINTECH',
    stage: 'PROTOTYPE_READY',
    track: 'PROTOTYPE',
    durationDays: 21,
    prototypeType: 'WEBSITE',
    prototypeUrl: 'https://khataflow-demo.example.in',
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['SOFTWARE_IT', 'STUDENT', 'DESIGN_CREATIVE'],
    targetInterests: ['FINTECH', 'SAAS'],
    targetProblems: ['SAVING_MONEY', 'HOME_LIVING', 'PRODUCTIVITY'],
    targetCities: ['Bengaluru', 'Pune', 'Mumbai', 'Hyderabad'],
    pmfProfile: 'HIGH',
    reviewCount: 14,
    withCheckIns: true,
    withAiSummary: true,
  },
  {
    id: 'demo_idea_02',
    founderUsername: 'demo_founder',
    title: 'BhashaCode — Hinglish & Tamil Interactive DSA & Code Reviewer',
    pitch:
      'Learn system design and debug real PRs in Hinglish or Tamil voice explanations tuned for tier-2 engineering students.',
    problem:
      'First-gen college coders understand logic quickly in native speech but get stuck deciphering dense English textbook documentation.',
    howItWorks:
      'Paste any snippet or GitHub PR link to get step-by-step Hinglish audio walkthroughs and live complexity dry-runs.',
    category: 'EDTECH',
    stage: 'PROTOTYPE_READY',
    track: 'PROTOTYPE',
    durationDays: 21,
    prototypeType: 'WEBSITE',
    prototypeUrl: 'https://bhashacode-demo.example.in',
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['STUDENT', 'SOFTWARE_IT'],
    targetInterests: ['EDTECH', 'AI_ML', 'SAAS'],
    targetProblems: ['LEARNING', 'CAREER_GROWTH'],
    targetCities: ['Pune', 'Jaipur', 'Indore', 'Chennai'],
    pmfProfile: 'HIGH',
    reviewCount: 11,
    withCheckIns: true,
    withAiSummary: true,
  },
  {
    id: 'demo_idea_03',
    founderUsername: 'demo_founder',
    title: 'MetroSplit — Dynamic Office Cab Pooling Along Metro Corridors',
    pitch:
      'Match verified tech-park commuters traveling between last-mile metro stations and corporate hubs in under 90 seconds.',
    problem:
      'Last-mile autos from metro stations cost ₹120–180 daily and cancel frequently during peak monsoon hours.',
    howItWorks:
      'Verify corporate work email, pick your metro exit and tech park arrival slot, and split fixed ₹35–50 co-rider seats.',
    category: 'TRAVEL',
    stage: 'BUILDING',
    track: 'THEORY',
    durationDays: 14,
    prototypeType: null,
    prototypeUrl: null,
    visibility: 'PUBLIC',
    status: 'CLOSED',
    payMode: 'MONTHLY',
    targetProfessions: ['SOFTWARE_IT', 'BUSINESS_SALES', 'FINANCE'],
    targetInterests: ['TRAVEL', 'SUSTAINABILITY'],
    targetProblems: ['TRAVEL', 'SAVING_MONEY', 'SAFETY'],
    targetCities: ['Bengaluru', 'Gurugram', 'Mumbai'],
    pmfProfile: 'LOW',
    reviewCount: 12,
    withCheckIns: false,
    withAiSummary: true,
  },
  {
    id: 'demo_idea_04',
    founderUsername: 'demo_founder',
    title: 'KiranaPulse — Voice-First WhatsApp Reordering for Neighbourhood Stores',
    pitch:
      'Private beta workflow turning shopkeeper voice notes into crisp distributor PO sheets with credit ledger tracking.',
    problem:
      'Kirana store owners lose 15% margin on stockouts because tracking 400+ SKUs across 8 wholesale distributors happens on paper slips.',
    howItWorks:
      'Shopkeepers send a 20-second Hindi/Marathi voice note at closing time; KiranaPulse parses SKUs, compares distributor rates, and dispatches POs.',
    category: 'SAAS',
    stage: 'PROTOTYPE_READY',
    track: 'PROTOTYPE',
    durationDays: 21,
    prototypeType: 'ANDROID',
    prototypeUrl: 'https://kiranapulse-demo.example.in',
    visibility: 'PRIVATE',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['BUSINESS_SALES', 'SELF_EMPLOYED'],
    targetInterests: ['SAAS', 'FINTECH', 'AI_ML'],
    targetProblems: ['STARTING_BUSINESS', 'PRODUCTIVITY'],
    targetCities: ['Pune', 'Nagpur', 'Indore', 'Surat'],
    pmfProfile: 'HIGH',
    reviewCount: 7,
    withCheckIns: true,
    withAiSummary: true,
  },
  {
    id: 'demo_idea_05',
    founderUsername: 'ananya_kisan',
    title: 'KisanLink — Farmgate Crate Booking & Shared Cold-Chain Trucks',
    pitch:
      'Let FPOs book per-crate refrigerated truck slots directly to Pune & Mumbai mandis with live temperature telemetry.',
    problem:
      'Small tomato and grape growers lose up to 28% harvest value waiting to fill a whole 5-ton truck.',
    howItWorks:
      'Book 10–50 crate slots along daily highway cold-chain loops and get WhatsApp arrival and spoilage alerts.',
    category: 'AGRITECH',
    stage: 'PROTOTYPE_READY',
    track: 'PROTOTYPE',
    durationDays: 21,
    prototypeType: 'WEBSITE',
    prototypeUrl: 'https://kisanlink-demo.example.in',
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['BUSINESS_SALES', 'SELF_EMPLOYED', 'SOFTWARE_IT'],
    targetInterests: ['AGRITECH', 'LOGISTICS', 'SAAS'],
    targetProblems: ['STARTING_BUSINESS', 'FOOD', 'PRODUCTIVITY'],
    targetCities: ['Pune', 'Nashik', 'Mumbai', 'Nagpur'],
    pmfProfile: 'HIGH',
    reviewCount: 12,
    withCheckIns: true,
    withAiSummary: true,
  },
  {
    id: 'demo_idea_06',
    founderUsername: 'rohan_proptech',
    title: 'CampusRent — Peer-to-Peer Semester Furniture & Bike Rental',
    pitch:
      'Rent study desks, coolers, and cycles directly from graduating seniors on campus before moving out.',
    problem:
      'Hostel students overpay middlemen brokers every July and scrap perfectly usable study furniture at graduation.',
    howItWorks:
      'Seniors list dorm gear 3 weeks before finals; incoming batches reserve items with campus ID verification.',
    category: 'REAL_ESTATE',
    stage: 'JUST_AN_IDEA',
    track: 'THEORY',
    durationDays: 14,
    prototypeType: null,
    prototypeUrl: null,
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'ONE_TIME',
    targetProfessions: ['STUDENT'],
    targetInterests: ['REAL_ESTATE', 'D2C', 'SUSTAINABILITY'],
    targetProblems: ['SAVING_MONEY', 'HOME_LIVING'],
    targetCities: ['Pune', 'Delhi', 'Chennai', 'Bengaluru'],
    pmfProfile: 'LOW',
    reviewCount: 11,
    withCheckIns: false,
    withAiSummary: false,
  },
  {
    id: 'demo_idea_07',
    founderUsername: 'vikram_healthtech',
    title: 'VaidyaVoice — Regional Language OPD Summary & Pill Scheduler',
    pitch:
      'Convert messy handwritten prescriptions into clear Marathi, Tamil, or Hindi voice reminders for elderly patients.',
    problem:
      'Patients miss 40% of follow-up doses because handwritten English prescriptions leave older relatives guessing timings.',
    howItWorks:
      'Snap a photo of the prescription or clinic summary; VaidyaVoice verifies dosage conflicts and triggers regional WhatsApp voice cues.',
    category: 'HEALTHTECH',
    stage: 'PROTOTYPE_READY',
    track: 'PROTOTYPE',
    durationDays: 21,
    prototypeType: 'ANDROID',
    prototypeUrl: 'https://vaidyavoice-demo.example.in',
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['HEALTHCARE', 'SOFTWARE_IT'],
    targetInterests: ['HEALTHTECH', 'AI_ML'],
    targetProblems: ['HEALTH_FITNESS', 'SAFETY', 'PARENTING'],
    targetCities: ['Chennai', 'Pune', 'Mumbai', 'Kochi'],
    pmfProfile: 'HIGH',
    reviewCount: 10,
    withCheckIns: true,
    withAiSummary: true,
  },
  {
    id: 'demo_idea_08',
    founderUsername: 'sneha_finops',
    title: 'TaxMitra — Zero-Jargon Advance Tax & GST Copilot for Solo Consultants',
    pitch:
      'Auto-detect international Stripe/Wise payouts, apply Section 44ADA rules, and remind before quarterly advance tax deadlines.',
    problem:
      'Indian SaaS contractors hit unexpected 234B/234C interest penalties because CAs only chase receipts in July.',
    howItWorks:
      'Connect read-only bank/invoice exports to see real-time 44ADA safe-harbor tax set-aside alerts every Friday.',
    category: 'FINTECH',
    stage: 'BUILDING',
    track: 'PROTOTYPE',
    durationDays: 14,
    prototypeType: 'WEBSITE',
    prototypeUrl: 'https://taxmitra-demo.example.in',
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['SOFTWARE_IT', 'DESIGN_CREATIVE', 'SELF_EMPLOYED', 'FINANCE'],
    targetInterests: ['FINTECH', 'SAAS'],
    targetProblems: ['SAVING_MONEY', 'STARTING_BUSINESS', 'PRODUCTIVITY'],
    targetCities: ['Ahmedabad', 'Bengaluru', 'Pune', 'Mumbai'],
    pmfProfile: 'HIGH',
    reviewCount: 7,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_09',
    founderUsername: 'kavya_d2c',
    title: 'DesiGrain — Zero-Maida Bajra & Ragi Office Desk Snack Boxes',
    pitch:
      'Curated roasted millet snack subscriptions sized for 4 PM tea breaks without palm oil or sugar crashes.',
    problem:
      'Working professionals reach for fried namkeen at 4 PM because healthy packaged snacks taste like cardboard or cost ₹120/pack.',
    howItWorks:
      'Pick a 15-pouch monthly trial box from Rajasthani farmer collectives with QR farm batch origin.',
    category: 'D2C',
    stage: 'LAUNCHED',
    track: 'THEORY',
    durationDays: 14,
    prototypeType: null,
    prototypeUrl: null,
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['SOFTWARE_IT', 'DESIGN_CREATIVE', 'BUSINESS_SALES'],
    targetInterests: ['D2C', 'FOOD_BEVERAGE', 'FITNESS_WELLNESS'],
    targetProblems: ['FOOD', 'HEALTH_FITNESS'],
    targetCities: ['Jaipur', 'Delhi', 'Mumbai', 'Bengaluru'],
    pmfProfile: 'MEDIUM',
    reviewCount: 6,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_10',
    founderUsername: 'arjun_mobility',
    title: 'VoltPin — Community-Verified Live EV Charger Queue Map',
    pitch:
      'Real-time UPI-verified status for 2-wheeler & 4-wheeler fast chargers showing actual working connectors vs broken stalls.',
    problem:
      '40% of listed public EV chargers are blocked, offline, or have broken CCS2 guns, stranding highway and gig riders.',
    howItWorks:
      'Riders check-in with live voltage snapshots to earn charging credits, updating stall reliability scores within minutes.',
    category: 'SUSTAINABILITY',
    stage: 'PROTOTYPE_READY',
    track: 'PROTOTYPE',
    durationDays: 21,
    prototypeType: 'ANDROID',
    prototypeUrl: 'https://voltpin-demo.example.in',
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['SOFTWARE_IT', 'SELF_EMPLOYED'],
    targetInterests: ['SUSTAINABILITY', 'TRAVEL'],
    targetProblems: ['TRAVEL', 'SAVING_MONEY'],
    targetCities: ['Kolkata', 'Bengaluru', 'Pune', 'Hyderabad'],
    pmfProfile: 'MEDIUM',
    reviewCount: 6,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_11',
    founderUsername: 'meera_edtech',
    title: 'VidyaSpark — Offline-First Micro-Science Sims for State Boards',
    pitch:
      'Downloadable 15 MB interactive physics & chemistry labs in Malayalam and Hindi that run smoothly on ₹7,000 tablets.',
    problem:
      'Schools outside metros rarely have working wet labs, leaving Class 9–12 students memorizing diagrams blindly.',
    howItWorks:
      'Teachers sync 1-week lab packs once over school Wi-Fi and run live classroom experiments offline.',
    category: 'EDTECH',
    stage: 'PROTOTYPE_READY',
    track: 'PROTOTYPE',
    durationDays: 21,
    prototypeType: 'WEBSITE',
    prototypeUrl: 'https://vidyaspark-demo.example.in',
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'ONE_TIME',
    targetProfessions: ['EDUCATION', 'STUDENT'],
    targetInterests: ['EDTECH', 'SOCIAL'],
    targetProblems: ['LEARNING', 'PARENTING'],
    targetCities: ['Kochi', 'Lucknow', 'Jaipur'],
    pmfProfile: 'HIGH',
    reviewCount: 5,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_12',
    founderUsername: 'siddharth_cloud',
    title: 'PulseOps — Rupee-Priced Neon & Webhook Latency Watchdog',
    pitch:
      'Dead-simple UPI subscription monitor alerting founders on WhatsApp before free-tier Neon or payment webhooks stall.',
    problem:
      'Early teams discover silent webhook timeouts or DB cold-starts only after angry customer tweets.',
    howItWorks:
      'Add one health URL and Razorpay webhook mirror; get P95 latency alerts directly in Slack or WhatsApp.',
    category: 'SAAS',
    stage: 'BUILDING',
    track: 'THEORY',
    durationDays: 14,
    prototypeType: null,
    prototypeUrl: null,
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['SOFTWARE_IT'],
    targetInterests: ['SAAS', 'AI_ML'],
    targetProblems: ['PRODUCTIVITY', 'STARTING_BUSINESS'],
    targetCities: ['Hyderabad', 'Bengaluru', 'Pune'],
    pmfProfile: 'MEDIUM',
    reviewCount: 5,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_13',
    founderUsername: 'nisha_care',
    title: 'CareSetu — Verified Vitals & Errand Companion for Aging Parents',
    pitch:
      'Weekly nurse visits, lab pickups, and bilingual WhatsApp updates for working children living away from aging parents.',
    problem:
      'Remote professionals panic during minor fevers or lab appointments because unverified local helpers lack medical accountability.',
    howItWorks:
      'Schedule standardized 45-minute companion check-ins with live vitals logs and doctor escalation clips.',
    category: 'HEALTHTECH',
    stage: 'PROTOTYPE_READY',
    track: 'THEORY',
    durationDays: 14,
    prototypeType: null,
    prototypeUrl: null,
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['SOFTWARE_IT', 'HEALTHCARE', 'FINANCE'],
    targetInterests: ['HEALTHTECH', 'FITNESS_WELLNESS'],
    targetProblems: ['SAFETY', 'HEALTH_FITNESS', 'PARENTING'],
    targetCities: ['Chandigarh', 'Delhi', 'Mumbai', 'Pune'],
    pmfProfile: 'HIGH',
    reviewCount: 5,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_14',
    founderUsername: 'karthik_media',
    title: 'SwarClip — Auto-Dubbed Short Reels for Regional Tech Podcasts',
    pitch:
      'Turn 60-minute English founder interviews into lip-synced 45-second Hindi, Telugu, and Kannada creator clips.',
    problem:
      'Independent regional creators spend ₹15,000/month outsourcing subtitling and dubbing for short-form growth.',
    howItWorks:
      'Upload YouTube podcast links, pick target regional voices, and export ready-to-post vertical reels.',
    category: 'AI_ML',
    stage: 'BUILDING',
    track: 'PROTOTYPE',
    durationDays: 14,
    prototypeType: 'VIDEO',
    prototypeUrl: 'https://swarclip-demo.example.in',
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['DESIGN_CREATIVE', 'SOFTWARE_IT', 'STUDENT'],
    targetInterests: ['AI_ML', 'ENTERTAINMENT', 'SOCIAL'],
    targetProblems: ['ENTERTAINMENT', 'CAREER_GROWTH'],
    targetCities: ['Bengaluru', 'Hyderabad', 'Mumbai'],
    pmfProfile: 'MEDIUM',
    reviewCount: 4,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_15',
    founderUsername: 'pooja_foods',
    title: 'DabbaCraft — Macro-Tracked Homestyle Office Lunch Tiffins',
    pitch:
      'Pause-anytime tiffin plans delivering 35g-protein North and South Indian lunches straight to coworking hubs.',
    problem:
      'Swiggy daily bowls quickly cross ₹7,500/month while regular dabbas pack excess oil and low protein.',
    howItWorks:
      'Choose weekly spice preferences, pause on WFH days before 9 AM, and receive steel-box meals at 1 PM.',
    category: 'FOOD_BEVERAGE',
    stage: 'LAUNCHED',
    track: 'THEORY',
    durationDays: 14,
    prototypeType: null,
    prototypeUrl: null,
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['SOFTWARE_IT', 'BUSINESS_SALES', 'FINANCE'],
    targetInterests: ['FOOD_BEVERAGE', 'FITNESS_WELLNESS'],
    targetProblems: ['FOOD', 'HEALTH_FITNESS', 'PRODUCTIVITY'],
    targetCities: ['Mumbai', 'Pune', 'Bengaluru'],
    pmfProfile: 'MEDIUM',
    reviewCount: 4,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_16',
    founderUsername: 'rohan_proptech',
    title: 'RentSure — Escrow-Protected Landlord & Tenant Deposit Ledger',
    pitch:
      'Lock rental security deposits with photo-timestamped move-in checklists so unfair deduction disputes end.',
    problem:
      'Moving cities in India often means fighting landlords for ₹60,000+ security deposits over undocumented scratches.',
    howItWorks:
      'Record 12 room photos at handover; mutually release or mediate repairs from transparent escrow at move-out.',
    category: 'REAL_ESTATE',
    stage: 'BUILDING',
    track: 'THEORY',
    durationDays: 21,
    prototypeType: null,
    prototypeUrl: null,
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'ONE_TIME',
    targetProfessions: ['SOFTWARE_IT', 'FINANCE', 'DESIGN_CREATIVE'],
    targetInterests: ['REAL_ESTATE', 'FINTECH'],
    targetProblems: ['HOME_LIVING', 'SAVING_MONEY', 'SAFETY'],
    targetCities: ['Bengaluru', 'Gurugram', 'Pune', 'Mumbai'],
    pmfProfile: 'HIGH',
    reviewCount: 5,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_17',
    founderUsername: 'ananya_kisan',
    title: 'SoilSense — ₹499 Smartphone Nitrogen Strip Reader for Polyhouses',
    pitch:
      'Scan low-cost paper soil strips under normal phone flash to calibrate exact drip-fertigation doses.',
    problem:
      'Lab soil testing takes 18 days per sample while smallholder farmers over-apply urea blindly.',
    howItWorks:
      'Dip colorimetric strip, hold beside the calibration card inside the app, and get per-acre fertilizer mix ratios.',
    category: 'AGRITECH',
    stage: 'JUST_AN_IDEA',
    track: 'THEORY',
    durationDays: 14,
    prototypeType: null,
    prototypeUrl: null,
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'ONE_TIME',
    targetProfessions: ['SELF_EMPLOYED', 'EDUCATION'],
    targetInterests: ['AGRITECH', 'SUSTAINABILITY'],
    targetProblems: ['STARTING_BUSINESS', 'SAVING_MONEY'],
    targetCities: ['Pune', 'Indore', 'Ahmedabad'],
    pmfProfile: 'MEDIUM',
    reviewCount: 4,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_18',
    founderUsername: 'vikram_healthtech',
    title: 'SleepSutra — CBT-I Insomnia Coaching for Shift & On-Call Engineers',
    pitch:
      '14-day circadian reset protocol tailored to rotating IT support rosters and late-night deployments.',
    problem:
      'Generic meditation apps ignore 2 AM PagerDuty spikes and rotating US-overlap work shifts.',
    howItWorks:
      'Log actual pager wake-ups and caffeine timing to receive personalized morning light & wind-down windows.',
    category: 'FITNESS_WELLNESS',
    stage: 'BUILDING',
    track: 'THEORY',
    durationDays: 14,
    prototypeType: null,
    prototypeUrl: null,
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['SOFTWARE_IT', 'HEALTHCARE'],
    targetInterests: ['FITNESS_WELLNESS', 'HEALTHTECH'],
    targetProblems: ['HEALTH_FITNESS', 'MENTAL_WELLBEING', 'PRODUCTIVITY'],
    targetCities: ['Bengaluru', 'Hyderabad', 'Chennai', 'Pune'],
    pmfProfile: 'MEDIUM',
    reviewCount: 4,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_19',
    founderUsername: 'sneha_finops',
    title: 'GoldChit — Transparent Digital SGB & Recurring SIP Circles for Families',
    pitch:
      'Modernize neighbourhood family savings committees with verifiable UPI receipts and automated gold-bond goals.',
    problem:
      'Informal neighbourhood chits still suffer missed collections and zero audit trail for festival savings.',
    howItWorks:
      'Invite 8–12 trusted relatives, automate monthly UPI mandates, and track shared wedding or Diwali corpus milestones.',
    category: 'FINTECH',
    stage: 'JUST_AN_IDEA',
    track: 'THEORY',
    durationDays: 14,
    prototypeType: null,
    prototypeUrl: null,
    visibility: 'PUBLIC',
    status: 'CLOSED',
    payMode: 'MONTHLY',
    targetProfessions: ['BUSINESS_SALES', 'FINANCE', 'HOMEMAKER'],
    targetInterests: ['FINTECH', 'SOCIAL'],
    targetProblems: ['SAVING_MONEY', 'PARENTING'],
    targetCities: ['Ahmedabad', 'Surat', 'Jaipur'],
    pmfProfile: 'LOW',
    reviewCount: 4,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_20',
    founderUsername: 'siddharth_cloud',
    title: 'ParcelGuard — Hyperlocal D2C Return Fraud & COD RTO Predictor',
    pitch:
      'Flag high-RTO pin codes and habitual serial-return shoppers right inside Shopify/WooCommerce COD checkout.',
    problem:
      'Indian D2C apparel brands lose up to 32% of Cash-on-Delivery shipments to fake addresses and impulse rejections.',
    howItWorks:
      'Cross-check behavioural checkout cues against anonymized consortium RTO logs to trigger ₹49 token advance or OTP.',
    category: 'LOGISTICS',
    stage: 'PROTOTYPE_READY',
    track: 'PROTOTYPE',
    durationDays: 14,
    prototypeType: 'WEBSITE',
    prototypeUrl: 'https://parcelguard-demo.example.in',
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['BUSINESS_SALES', 'SOFTWARE_IT', 'SELF_EMPLOYED'],
    targetInterests: ['LOGISTICS', 'D2C', 'SAAS'],
    targetProblems: ['STARTING_BUSINESS', 'SAVING_MONEY'],
    targetCities: ['Surat', 'Delhi', 'Bengaluru', 'Mumbai'],
    pmfProfile: 'HIGH',
    reviewCount: 5,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_21',
    founderUsername: 'meera_edtech',
    title: 'MockVani — AI Spoken Interview Practice for Banking & SSC Aspirants',
    pitch:
      'Practice SBI PO and interview panels in English or Hindi with instant filler-word and clarity feedback.',
    problem:
      'Coaching mocks in Delhi cost ₹4,000 per session while aspirants from smaller towns lack structured speaking practice.',
    howItWorks:
      'Answer realistic panel prompts via mic and receive scored rubric feedback on pace, structure, and current-affairs depth.',
    category: 'AI_ML',
    stage: 'PROTOTYPE_READY',
    track: 'PROTOTYPE',
    durationDays: 21,
    prototypeType: 'WEBSITE',
    prototypeUrl: 'https://mockvani-demo.example.in',
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['STUDENT', 'EDUCATION'],
    targetInterests: ['AI_ML', 'EDTECH'],
    targetProblems: ['CAREER_GROWTH', 'LEARNING'],
    targetCities: ['Lucknow', 'Delhi', 'Jaipur', 'Nagpur'],
    pmfProfile: 'HIGH',
    reviewCount: 5,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_22',
    founderUsername: 'kavya_d2c',
    title: 'RePack — Returnable Steel Packaging Loop for Hyperlocal D2C',
    pitch:
      'Replace single-use corrugated bubble mailers with sleek zip-seal return pouches picked up during next grocery drop.',
    problem:
      'Urban households throw out mountains of glossy plastic mailers every week without any practical reuse loop.',
    howItWorks:
      'Opt into RePack at checkout; leave empty pouches outside your door for cashback points on next order.',
    category: 'SUSTAINABILITY',
    stage: 'JUST_AN_IDEA',
    track: 'THEORY',
    durationDays: 14,
    prototypeType: null,
    prototypeUrl: null,
    visibility: 'PUBLIC',
    status: 'CLOSED',
    payMode: 'ONE_TIME',
    targetProfessions: ['DESIGN_CREATIVE', 'SOFTWARE_IT'],
    targetInterests: ['SUSTAINABILITY', 'D2C', 'LOGISTICS'],
    targetProblems: ['SHOPPING', 'HOME_LIVING'],
    targetCities: ['Bengaluru', 'Mumbai', 'Pune'],
    pmfProfile: 'LOW',
    reviewCount: 4,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_23',
    founderUsername: 'karthik_media',
    title: 'ClubTable — Curated Supper Clubs for Solo Newcomers in Tier-1 Cities',
    pitch:
      'Match 6 verified professionals over regional home-chef dinners every Saturday without awkward networking name tags.',
    problem:
      'Relocating for a first tech job leaves newcomers staring at screens all weekend with dating apps as the only social option.',
    howItWorks:
      'Verify LinkedIn + city vibe preferences; unlock restaurant table details 24 hours prior.',
    category: 'SOCIAL',
    stage: 'BUILDING',
    track: 'THEORY',
    durationDays: 14,
    prototypeType: null,
    prototypeUrl: null,
    visibility: 'PUBLIC',
    status: 'LIVE',
    payMode: 'ONE_TIME',
    targetProfessions: ['SOFTWARE_IT', 'DESIGN_CREATIVE', 'FINANCE'],
    targetInterests: ['SOCIAL', 'FOOD_BEVERAGE', 'ENTERTAINMENT'],
    targetProblems: ['ENTERTAINMENT', 'MENTAL_WELLBEING'],
    targetCities: ['Bengaluru', 'Mumbai', 'Delhi'],
    pmfProfile: 'MEDIUM',
    reviewCount: 4,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_24',
    founderUsername: 'siddharth_cloud',
    title: 'FinMesh — NDA-Gated Account Aggregator Sandbox for Lending Startups',
    pitch:
      'Pre-seed API mocking RBI Account Aggregator FIP flows locally so fintech engineers ship underwriting tests 5x faster.',
    problem:
      'Fintech dev teams wait 6 weeks for live AA sandbox keys just to test consent screens and edge-case bank JSON.',
    howItWorks:
      'Drop in our OpenAPI mock endpoint and replay anonymized Indian salary, UPI, and GST statement streams locally.',
    category: 'FINTECH',
    stage: 'PROTOTYPE_READY',
    track: 'PROTOTYPE',
    durationDays: 21,
    prototypeType: 'WEBSITE',
    prototypeUrl: 'https://finmesh-demo.example.in',
    visibility: 'PRIVATE',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['SOFTWARE_IT', 'FINANCE'],
    targetInterests: ['FINTECH', 'SAAS'],
    targetProblems: ['PRODUCTIVITY', 'STARTING_BUSINESS', 'SAVING_MONEY'],
    targetCities: ['Pune', 'Bengaluru', 'Hyderabad', 'Mumbai'],
    pmfProfile: 'HIGH',
    reviewCount: 4,
    withCheckIns: false,
  },
  {
    id: 'demo_idea_25',
    founderUsername: 'nisha_care',
    title: 'MedSafe — Confidential Clinical Trial Screener for Oncology Clinics',
    pitch:
      'Private matching engine helping tier-2 oncologists check open Indian clinical trial eligibility in 60 seconds.',
    problem:
      'Specialists miss active domestic trials because PDF inclusion criteria are scattered across registries.',
    howItWorks:
      'Enter de-identified staging parameters to rank eligible centres in Mumbai, Chennai, and Bengaluru.',
    category: 'HEALTHTECH',
    stage: 'BUILDING',
    track: 'THEORY',
    durationDays: 21,
    prototypeType: null,
    prototypeUrl: null,
    visibility: 'PRIVATE',
    status: 'LIVE',
    payMode: 'MONTHLY',
    targetProfessions: ['HEALTHCARE'],
    targetInterests: ['HEALTHTECH', 'AI_ML'],
    targetProblems: ['HEALTH_FITNESS', 'SAFETY'],
    targetCities: ['Chandigarh', 'Chennai', 'Mumbai'],
    pmfProfile: 'MEDIUM',
    reviewCount: 3,
    withCheckIns: false,
  },
];

function getReviewSpecsForIndex(
  idea: DemoIdeaSpec,
  idx: number,
  testerCity: string,
  testerProfession: Profession,
): {
  reaction: ReactionValue;
  disappointment: DisappointmentLevel;
  payBand: PayBand;
  notifyAtLaunch: boolean;
  helpful: boolean | null;
  problemSolved: string;
  worry: string;
  mainBenefit: string;
} {
  let disappointment: DisappointmentLevel;
  let reaction: ReactionValue;
  let payBand: PayBand;

  if (idea.pmfProfile === 'HIGH') {
    if (idx % 10 < 6) {
      disappointment = 'VERY_DISAPPOINTED';
      reaction = 'USE';
      payBand = idx % 2 === 0 ? 'INR_100_499' : 'INR_500_1999';
    } else if (idx % 10 < 9) {
      disappointment = 'SOMEWHAT_DISAPPOINTED';
      reaction = 'MAYBE';
      payBand = 'INR_1_99';
    } else {
      disappointment = 'NOT_DISAPPOINTED';
      reaction = 'PASS';
      payBand = 'FREE_ONLY';
    }
  } else if (idea.pmfProfile === 'LOW') {
    if (idx % 10 < 2) {
      disappointment = 'VERY_DISAPPOINTED';
      reaction = 'MAYBE';
      payBand = 'INR_1_99';
    } else if (idx % 10 < 6) {
      disappointment = 'SOMEWHAT_DISAPPOINTED';
      reaction = 'MAYBE';
      payBand = 'FREE_ONLY';
    } else {
      disappointment = 'NOT_DISAPPOINTED';
      reaction = 'PASS';
      payBand = 'NOTHING';
    }
  } else {
    if (idx % 10 < 4) {
      disappointment = 'VERY_DISAPPOINTED';
      reaction = 'USE';
      payBand = 'INR_100_499';
    } else if (idx % 10 < 8) {
      disappointment = 'SOMEWHAT_DISAPPOINTED';
      reaction = 'MAYBE';
      payBand = 'INR_1_99';
    } else {
      disappointment = 'NOT_DISAPPOINTED';
      reaction = 'PASS';
      payBand = 'FREE_ONLY';
    }
  }

  const shortTitle = idea.title.split('—')[0]?.trim() ?? idea.title;
  const profLabel = testerProfession.toLowerCase().replace(/_/g, ' ');

  const problemSolved =
    idea.pmfProfile === 'LOW'
      ? `In ${testerCity}, ${shortTitle} addresses a secondary annoyance for ${profLabel} users, though existing habits already solve most of it.`
      : `For ${profLabel} folks in ${testerCity}, ${shortTitle} eliminates manual back-and-forth and saves noticeable weekly effort.`;

  const worry =
    idea.pmfProfile === 'HIGH'
      ? `Biggest concern from ${testerCity} perspective is making onboarding zero-friction and ensuring UPI or regional support works reliably (#${idx + 1}).`
      : `Main risk in ${testerCity} is switching cost: users may hesitate to leave WhatsApp groups or free alternatives unless reliability is proven (#${idx + 1}).`;

  const mainBenefit =
    idea.pmfProfile === 'HIGH'
      ? `Clear time and cost savings with crisp workflow suited for everyday Indian ${profLabel} usage (#${idx + 1}).`
      : `Straightforward concept, though value needs sharper differentiation for ${testerCity} power users (#${idx + 1}).`;

  return {
    reaction,
    disappointment,
    payBand,
    notifyAtLaunch: disappointment === 'VERY_DISAPPOINTED',
    helpful: idx < 4 ? true : idx === 6 ? false : null,
    problemSolved,
    worry,
    mainBenefit,
  };
}

export interface DemoSeedSummary {
  founders: number;
  testers: number;
  ideas: number;
  reviews: number;
  matches: number;
}

async function runInBatches<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIdx = 0;
  const runWorker = async () => {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await worker(items[idx]!, idx);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => runWorker()));
  return results;
}

export async function runDemoSeed(db: PrismaClient): Promise<DemoSeedSummary> {
  const testerSpecs = buildTesterSpecs();

  // 1. Ensure 12 founders exist with profiles
  const founderIdByUsername = new Map<string, string>();
  const founders = await runInBatches(DEMO_FOUNDERS, 8, async (spec) => {
    const existing = await db.user.findFirst({
      where: { OR: [{ email: spec.email }, { username: spec.username }] },
      select: { id: true },
    });

    return existing
      ? db.user.update({
          where: { id: existing.id },
          data: {
            email: spec.email,
            username: spec.username,
            name: spec.name,
            role: spec.isDemo ? 'FOUNDER' : 'BOTH',
            isDemo: spec.isDemo,
            emailVerified: true,
            onboardingCompleted: true,
            linkedinVerified: true,
            isBanned: false,
            deletedAt: null,
            reputation: spec.reputation,
            reputationTier: spec.tier,
            profile: {
              upsert: {
                create: {
                  ageGroup: spec.ageGroup,
                  city: spec.city,
                  state: spec.state,
                  profession: spec.profession,
                  lifeStage: spec.lifeStage,
                  interests: spec.interests,
                  problems: spec.problems,
                  bio: spec.bio,
                  company: spec.company,
                },
                update: {
                  ageGroup: spec.ageGroup,
                  city: spec.city,
                  state: spec.state,
                  profession: spec.profession,
                  lifeStage: spec.lifeStage,
                  interests: spec.interests,
                  problems: spec.problems,
                  bio: spec.bio,
                  company: spec.company,
                },
              },
            },
          },
          select: { id: true, username: true },
        })
      : db.user.create({
          data: {
            email: spec.email,
            username: spec.username,
            name: spec.name,
            role: spec.isDemo ? 'FOUNDER' : 'BOTH',
            isDemo: spec.isDemo,
            emailVerified: true,
            onboardingCompleted: true,
            linkedinVerified: true,
            consentAt: new Date(),
            reputation: spec.reputation,
            reputationTier: spec.tier,
            currentStreak: 5,
            longestStreak: 11,
            profile: {
              create: {
                ageGroup: spec.ageGroup,
                city: spec.city,
                state: spec.state,
                profession: spec.profession,
                lifeStage: spec.lifeStage,
                interests: spec.interests,
                problems: spec.problems,
                bio: spec.bio,
                company: spec.company,
              },
            },
            creditLedger: {
              create: {
                amount: CREDITS.SIGNUP_BONUS + 20,
                reason: 'SIGNUP_BONUS',
              },
            },
          },
          select: { id: true, username: true },
        });
  });

  for (const user of founders) {
    if (user.username) {
      founderIdByUsername.set(user.username, user.id);
    }
  }

  // 2. Ensure 40 testers exist with profiles
  const testerRecords = await runInBatches(testerSpecs, 10, async (spec) => {
    const existing = await db.user.findFirst({
      where: { OR: [{ email: spec.email }, { username: spec.username }] },
      select: { id: true },
    });

    const user = existing
      ? await db.user.update({
          where: { id: existing.id },
          data: {
            email: spec.email,
            username: spec.username,
            name: spec.name,
            role: 'TESTER',
            isDemo: spec.isDemo,
            emailVerified: true,
            onboardingCompleted: true,
            isBanned: false,
            deletedAt: null,
            reputation: spec.reputation,
            reputationTier: spec.tier,
            profile: {
              upsert: {
                create: {
                  ageGroup: spec.ageGroup,
                  city: spec.city,
                  state: spec.state,
                  profession: spec.profession,
                  lifeStage: spec.lifeStage,
                  interests: spec.interests,
                  problems: spec.problems,
                  bio: spec.bio,
                },
                update: {
                  ageGroup: spec.ageGroup,
                  city: spec.city,
                  state: spec.state,
                  profession: spec.profession,
                  lifeStage: spec.lifeStage,
                  interests: spec.interests,
                  problems: spec.problems,
                  bio: spec.bio,
                },
              },
            },
          },
          select: { id: true, username: true },
        })
      : await db.user.create({
          data: {
            email: spec.email,
            username: spec.username,
            name: spec.name,
            role: 'TESTER',
            isDemo: spec.isDemo,
            emailVerified: true,
            onboardingCompleted: true,
            consentAt: new Date(),
            reputation: spec.reputation,
            reputationTier: spec.tier,
            currentStreak: spec.isDemo ? 4 : 2,
            longestStreak: spec.isDemo ? 7 : 5,
            profile: {
              create: {
                ageGroup: spec.ageGroup,
                city: spec.city,
                state: spec.state,
                profession: spec.profession,
                lifeStage: spec.lifeStage,
                interests: spec.interests,
                problems: spec.problems,
                bio: spec.bio,
              },
            },
            creditLedger: {
              create: {
                amount: CREDITS.SIGNUP_BONUS,
                reason: 'SIGNUP_BONUS',
              },
            },
          },
          select: { id: true, username: true },
        });
    return { id: user.id, username: user.username ?? spec.username, spec };
  });

  // Non-demo community testers (indices 1..39) are used to populate multi-reviewer reports,
  // keeping index 0 (`demo_tester`) fresh for feed exploration + one due check-in.
  const reviewPoolTesters = testerRecords.slice(1);
  const demoTester = testerRecords[0]!;
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  let totalReviews = 0;
  const matchRows: Array<{ ideaId: string; testerId: string; score: number }> = [];

  for (let ideaIdx = 0; ideaIdx < DEMO_IDEAS.length; ideaIdx++) {
    const spec = DEMO_IDEAS[ideaIdx]!;
    const founderId = founderIdByUsername.get(spec.founderUsername);
    if (!founderId) continue;

    const startsAt = new Date(now - (18 - (ideaIdx % 10)) * dayMs);
    const endsAt =
      spec.status === 'CLOSED'
        ? new Date(now - 2 * dayMs)
        : new Date(startsAt.getTime() + spec.durationDays * dayMs);

    await db.idea.upsert({
      where: { id: spec.id },
      update: {
        founderId,
        title: spec.title,
        pitch: spec.pitch,
        problem: spec.problem,
        howItWorks: spec.howItWorks,
        category: spec.category,
        stage: spec.stage,
        track: spec.track,
        durationDays: spec.durationDays,
        prototypeType: spec.prototypeType,
        prototypeUrl: spec.prototypeUrl,
        visibility: spec.visibility,
        status: spec.status,
        payMode: spec.payMode,
        isDemoContent: false,
        demoSessionId: '',
        startsAt,
        endsAt,
      },
      create: {
        id: spec.id,
        founderId,
        title: spec.title,
        pitch: spec.pitch,
        problem: spec.problem,
        howItWorks: spec.howItWorks,
        category: spec.category,
        stage: spec.stage,
        track: spec.track,
        durationDays: spec.durationDays,
        prototypeType: spec.prototypeType,
        prototypeUrl: spec.prototypeUrl,
        visibility: spec.visibility,
        status: spec.status,
        payMode: spec.payMode,
        currentVersion: 1,
        isDemoContent: false,
        demoSessionId: '',
        startsAt,
        endsAt,
        target: {
          create: {
            ageGroups: [],
            professions: spec.targetProfessions,
            lifeStages: [],
            interests: spec.targetInterests,
            problems: spec.targetProblems,
            cities: spec.targetCities,
          },
        },
        versions: {
          create: {
            number: 1,
            snapshot: {
              title: spec.title,
              pitch: spec.pitch,
              problem: spec.problem,
              howItWorks: spec.howItWorks,
              category: spec.category,
              stage: spec.stage,
              track: spec.track,
              durationDays: spec.durationDays,
              prototypeType: spec.prototypeType,
              prototypeUrl: spec.prototypeUrl,
              visibility: spec.visibility,
              payMode: spec.payMode,
              media: [],
            },
          },
        },
      },
    });

    // Compute matches for all 40 testers if idea is LIVE
    if (spec.status === 'LIVE') {
      const target = {
        category: spec.category,
        ageGroups: [],
        professions: spec.targetProfessions,
        lifeStages: [],
        interests: spec.targetInterests,
        problems: spec.targetProblems,
        cities: spec.targetCities,
      };
      for (const tester of testerRecords) {
        const score = scoreMatch(tester.spec, target);
        if (score >= MATCH_THRESHOLD || (tester.spec.isDemo && spec.id === 'demo_idea_24')) {
          matchRows.push({
            ideaId: spec.id,
            testerId: tester.id,
            score: Math.max(score, 85),
          });
        }
      }
    }

    // Seed reviews, views & reactions for this idea
    const viewsBatch = [];
    const reactionsBatch = [];
    const reviewsBatch = [];

    for (let r = 0; r < spec.reviewCount; r++) {
      const tester = reviewPoolTesters[(ideaIdx * 3 + r) % reviewPoolTesters.length]!;
      const rev = getReviewSpecsForIndex(spec, r, tester.spec.city, tester.spec.profession);
      const createdAt = new Date(startsAt.getTime() + (r + 1) * 18 * 60 * 60 * 1000);

      viewsBatch.push({
        ideaId: spec.id,
        userId: tester.id,
        viewedAt: createdAt,
        prototypeClickedAt: spec.track === 'PROTOTYPE' ? createdAt : null,
        isDemoContent: false,
        demoSessionId: '',
      });

      reactionsBatch.push({
        ideaId: spec.id,
        userId: tester.id,
        versionNumber: 1,
        value: rev.reaction,
        isDemoContent: false,
        demoSessionId: '',
      });

      reviewsBatch.push({
        id: `demo_rev_${spec.id}_${r + 1}`,
        ideaId: spec.id,
        testerId: tester.id,
        versionNumber: 1,
        problemSolved: rev.problemSolved,
        payBand: rev.payBand,
        worry: rev.worry,
        disappointment: rev.disappointment,
        mainBenefit: rev.mainBenefit,
        notifyAtLaunch: rev.notifyAtLaunch,
        durationSeconds: 65 + r * 7,
        contentHash: computeReviewContentHash(rev.problemSolved, rev.worry),
        helpful: rev.helpful,
        status: 'VISIBLE' as const,
        isDemoContent: false,
        demoSessionId: '',
        createdAt,
      });
      totalReviews += 1;
    }

    if (viewsBatch.length > 0) {
      await db.ideaView.createMany({ data: viewsBatch, skipDuplicates: true });
    }
    if (reactionsBatch.length > 0) {
      await db.reaction.createMany({ data: reactionsBatch, skipDuplicates: true });
    }
    if (reviewsBatch.length > 0) {
      await db.review.createMany({ data: reviewsBatch, skipDuplicates: true });
    }

    // Seed founder & tester discussion comments on top ideas
    if (ideaIdx < 8) {
      const reviewer = reviewPoolTesters[ideaIdx % reviewPoolTesters.length]!;
      const parentId = `demo_cmt_${spec.id}_1`;
      const replyId = `demo_cmt_${spec.id}_2`;

      await db.comment.upsert({
        where: { id: parentId },
        update: {
          body: `Tested from ${reviewer.spec.city} — clear problem focus. Curious how onboarding handles first-time UPI failures.`,
        },
        create: {
          id: parentId,
          ideaId: spec.id,
          authorId: reviewer.id,
          body: `Tested from ${reviewer.spec.city} — clear problem focus. Curious how onboarding handles first-time UPI failures.`,
          status: 'VISIBLE',
          isDemoContent: false,
          demoSessionId: '',
        },
      });

      await db.comment.upsert({
        where: { id: replyId },
        update: { parentId },
        create: {
          id: replyId,
          ideaId: spec.id,
          authorId: founderId,
          parentId,
          body: `Great catch! We are adding instant UPI intent fallback plus WhatsApp receipt links in Round 2.`,
          status: 'VISIBLE',
          isDemoContent: false,
          demoSessionId: '',
        },
      });

      await db.commentVote.createMany({
        data: [
          {
            commentId: parentId,
            userId: founderId,
            isDemoContent: false,
            demoSessionId: '',
          },
          {
            commentId: replyId,
            userId: reviewer.id,
            isDemoContent: false,
            demoSessionId: '',
          },
        ],
        skipDuplicates: true,
      });
    }

    // Seed realistic Day-7 / Day-14 / Final retention drop-off on flagship prototypes
    if (spec.withCheckIns && spec.track === 'PROTOTYPE') {
      const cohortCount = Math.min(8, spec.reviewCount);
      for (let p = 0; p < cohortCount; p++) {
        const participant = reviewPoolTesters[(ideaIdx * 5 + p) % reviewPoolTesters.length]!;
        const joinedAt = new Date(now - 22 * dayMs + p * 6 * 60 * 60 * 1000);
        const day7Done = p < Math.ceil(cohortCount * 0.8);
        const day14Done = p < Math.ceil(cohortCount * 0.6);
        const finalDone = p < Math.ceil(cohortCount * 0.4);
        const partId = `demo_part_${spec.id}_${p + 1}`;

        await db.testParticipation.upsert({
          where: {
            ideaId_testerId_versionNumber_demoSessionId: {
              ideaId: spec.id,
              testerId: participant.id,
              versionNumber: 1,
              demoSessionId: '',
            },
          },
          update: {
            status: finalDone ? 'COMPLETED' : 'ACTIVE',
          },
          create: {
            id: partId,
            ideaId: spec.id,
            testerId: participant.id,
            versionNumber: 1,
            joinedAt,
            status: finalDone ? 'COMPLETED' : 'ACTIVE',
            isDemoContent: false,
            demoSessionId: '',
            checkIns: {
              create: [
                {
                  number: 1,
                  dueAt: new Date(joinedAt.getTime() + 7 * dayMs),
                  completedAt: day7Done ? new Date(joinedAt.getTime() + 7 * dayMs + 3600000) : null,
                  usedThisWeek: day7Done ? p % 4 !== 3 : null,
                  frequency: day7Done ? 'FEW_TIMES' : null,
                  disappointment: day7Done ? 'VERY_DISAPPOINTED' : null,
                  whatChanged: day7Done ? 'Onboarding took under 2 minutes with real data.' : null,
                  fixFirst: day7Done
                    ? 'Speed up notification confirmation on slow mobile networks.'
                    : null,
                },
                {
                  number: 2,
                  dueAt: new Date(joinedAt.getTime() + 14 * dayMs),
                  completedAt: day14Done
                    ? new Date(joinedAt.getTime() + 14 * dayMs + 3600000)
                    : null,
                  usedThisWeek: day14Done ? true : null,
                  frequency: day14Done ? 'DAILY' : null,
                  disappointment: day14Done ? 'VERY_DISAPPOINTED' : null,
                  whatChanged: day14Done ? 'Used it twice during weekday routines.' : null,
                  fixFirst: day14Done
                    ? 'Add dark mode / lighter mobile layout for outdoor use.'
                    : null,
                },
                {
                  number: 3,
                  dueAt: new Date(joinedAt.getTime() + 21 * dayMs),
                  completedAt: finalDone
                    ? new Date(joinedAt.getTime() + 21 * dayMs + 3600000)
                    : null,
                  usedThisWeek: finalDone ? true : null,
                  frequency: finalDone ? 'DAILY' : null,
                  disappointment: finalDone ? 'VERY_DISAPPOINTED' : null,
                  whatChanged: finalDone ? 'Replaced my spreadsheet / manual habit cleanly.' : null,
                  fixFirst: finalDone ? 'Ready for paid pilot rollout with team sharing.' : null,
                },
              ],
            },
          },
        });
      }
    }

    // Seed pre-computed AI Feedback Summary on flagship report demos so CTO sees AI UI immediately
    if (spec.withAiSummary) {
      const strongPmf = spec.pmfProfile === 'HIGH';
      await db.aiSummary.upsert({
        where: {
          ideaId_versionNumber: { ideaId: spec.id, versionNumber: 1 },
        },
        update: {},
        create: {
          ideaId: spec.id,
          versionNumber: 1,
          content: {
            summary: strongPmf
              ? `Strong early pull from target Indian testers: over half report they would be very disappointed if ${spec.title.split('—')[0]?.trim()} disappeared, citing tangible weekly time savings.`
              : `Mixed signal in Round 1: testers understand the pitch, but only a minority see an urgent switch from existing free habits.`,
            loves: [
              'Fast setup tailored cleanly to Indian UPI / regional workflows',
              'Solves an annoying recurring pain without bloated enterprise screens',
            ],
            worries: [
              'Mobile reliability on low-bandwidth commutes needs offline graceful fallback',
              'Wants clearer pricing transparency before committing monthly',
            ],
            topFix: strongPmf
              ? 'Ship the zero-friction onboarding flow + WhatsApp notification trigger before expanding sectors.'
              : 'Tighten the core wedge around one high-frequency pain point before building extra modules.',
          },
        },
      });
    }
  }

  // 3. Give `demo_tester` an active joined prototype test (`demo_idea_05`) with Check-in #1 DUE right now
  await db.ideaView.upsert({
    where: {
      ideaId_userId_demoSessionId: {
        ideaId: 'demo_idea_05',
        userId: demoTester.id,
        demoSessionId: '',
      },
    },
    update: {},
    create: {
      ideaId: 'demo_idea_05',
      userId: demoTester.id,
      viewedAt: new Date(now - 8 * dayMs),
      prototypeClickedAt: new Date(now - 8 * dayMs),
      isDemoContent: false,
      demoSessionId: '',
    },
  });

  await db.testParticipation.upsert({
    where: {
      ideaId_testerId_versionNumber_demoSessionId: {
        ideaId: 'demo_idea_05',
        testerId: demoTester.id,
        versionNumber: 1,
        demoSessionId: '',
      },
    },
    update: {
      status: 'ACTIVE',
    },
    create: {
      ideaId: 'demo_idea_05',
      testerId: demoTester.id,
      versionNumber: 1,
      joinedAt: new Date(now - 8 * dayMs),
      status: 'ACTIVE',
      isDemoContent: false,
      demoSessionId: '',
      checkIns: {
        create: [
          {
            number: 1,
            dueAt: new Date(now - 2 * 60 * 60 * 1000),
          },
          {
            number: 2,
            dueAt: new Date(now + 6 * dayMs),
          },
          {
            number: 3,
            dueAt: new Date(now + 13 * dayMs),
          },
        ],
      },
    },
  });

  if (matchRows.length > 0) {
    await db.ideaMatch.createMany({
      data: matchRows,
      skipDuplicates: true,
    });
  }

  return {
    founders: DEMO_FOUNDERS.length,
    testers: testerRecords.length,
    ideas: DEMO_IDEAS.length,
    reviews: totalReviews,
    matches: matchRows.length,
  };
}

export async function resetDemoData(
  db: PrismaClient,
  options: { reseed?: boolean } = {},
): Promise<{
  deleted: {
    checkIns: number;
    participations: number;
    commentVotes: number;
    comments: number;
    reviews: number;
    reactions: number;
    views: number;
    acceptances: number;
    notifications: number;
    ideas: number;
  };
  seeded: DemoSeedSummary | null;
}> {
  const [
    checkIns,
    participations,
    commentVotes,
    comments,
    reviews,
    reactions,
    views,
    acceptances,
    notifications,
    ideas,
  ] = await db.$transaction([
    db.checkIn.deleteMany({ where: { isDemoContent: true } }),
    db.testParticipation.deleteMany({ where: { isDemoContent: true } }),
    db.commentVote.deleteMany({ where: { isDemoContent: true } }),
    db.comment.deleteMany({ where: { isDemoContent: true } }),
    db.review.deleteMany({ where: { isDemoContent: true } }),
    db.reaction.deleteMany({ where: { isDemoContent: true } }),
    db.ideaView.deleteMany({ where: { isDemoContent: true } }),
    db.confidentialityAcceptance.deleteMany({ where: { isDemoContent: true } }),
    db.notification.deleteMany({ where: { isDemoContent: true } }),
    db.idea.deleteMany({ where: { isDemoContent: true } }),
  ]);

  await db.refreshToken.deleteMany({
    where: { user: { isDemo: true } },
  });

  // Restore demo_tester's baseline prototype participation so Check-in #1 is DUE again after reset.
  await db.testParticipation.deleteMany({
    where: {
      ideaId: 'demo_idea_05',
      tester: { username: 'demo_tester' },
    },
  });

  const seeded = options.reseed === false ? null : await runDemoSeed(db);

  return {
    deleted: {
      checkIns: checkIns.count,
      participations: participations.count,
      commentVotes: commentVotes.count,
      comments: comments.count,
      reviews: reviews.count,
      reactions: reactions.count,
      views: views.count,
      acceptances: acceptances.count,
      notifications: notifications.count,
      ideas: ideas.count,
    },
    seeded,
  };
}
