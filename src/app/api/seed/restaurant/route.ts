import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import Project from '@/models/Project';
import Department from '@/models/Department';
import Task from '@/models/Task';

// ─── Helper: create a task with optional subtasks and checklist ───
async function createTask(
  data: {
    title: string;
    description?: string;
    department: string;
    project: string;
    status?: string;
    priority?: string;
    assignees?: string[];
    labels?: string[];
    dueDate?: Date;
    parentTask?: string;
    checklist?: string[];
  },
  subtasks?: {
    title: string;
    description?: string;
    status?: string;
    priority?: string;
    assignees?: string[];
    checklist?: string[];
    labels?: string[];
  }[]
) {
  const task = await Task.create({
    title: data.title,
    description: data.description,
    department: data.department,
    project: data.project,
    status: data.status || 'todo',
    priority: data.priority || 'medium',
    assignees: data.assignees || [],
    createdBy: data.assignees?.[0] || data.project, // fallback
    labels: data.labels || [],
    dueDate: data.dueDate,
    parentTask: data.parentTask || null,
    checklist: (data.checklist || []).map((text) => ({ text, completed: false })),
    order: 0,
  });

  if (subtasks && subtasks.length > 0) {
    for (let i = 0; i < subtasks.length; i++) {
      const sub = subtasks[i];
      await Task.create({
        title: sub.title,
        description: sub.description,
        department: data.department,
        project: data.project,
        status: sub.status || 'todo',
        priority: sub.priority || data.priority || 'medium',
        assignees: sub.assignees || data.assignees || [],
        createdBy: data.assignees?.[0] || data.project,
        labels: sub.labels || data.labels || [],
        parentTask: task._id,
        checklist: (sub.checklist || []).map((text) => ({ text, completed: false })),
        order: i,
      });
    }
  }

  return task;
}

export async function POST() {
  try {
    await connectDB();

    // ─── Get users ───
    const hashmat = await User.findOne({ email: 'hashmat@spacechips.com' });
    const fazan = await User.findOne({ email: 'fazan@spacechips.com' });
    const tahir = await User.findOne({ email: 'tahir@spacechips.com' });
    const ammir = await User.findOne({ email: 'ammir@spacechips.com' });

    if (!hashmat || !fazan || !tahir || !ammir) {
      return NextResponse.json({ success: false, error: 'Users not found. Run /api/seed first to create users.' }, { status: 400 });
    }

    const allUserIds = [hashmat._id, fazan._id, tahir._id, ammir._id];

    // ─── Check if project already exists ───
    const existing = await Project.findOne({ name: 'SpaceChips Restaurant' });
    if (existing) {
      return NextResponse.json({ success: false, error: 'SpaceChips Restaurant project already exists. Delete it first if you want to re-seed.' }, { status: 400 });
    }

    // ═══════════════════════════════════════════
    //  CREATE PROJECT
    // ═══════════════════════════════════════════
    const project = await Project.create({
      name: 'SpaceChips Restaurant',
      description: 'Full restaurant launch in Hornchurch, East London — menu, interior, staffing, marketing, operations, and everything in between.',
      color: '#f43f5e',
      owner: hashmat._id,
      members: allUserIds,
      status: 'active',
    });

    const pid = project._id.toString();
    const h = hashmat._id.toString();
    const f = fazan._id.toString();
    const t = tahir._id.toString();
    const a = ammir._id.toString();

    // ═══════════════════════════════════════════
    //  DEPARTMENTS
    // ═══════════════════════════════════════════

    const deptData = [
      { name: 'Digital Marketing', color: '#4c6ef5', description: 'Social media, content strategy, influencer outreach, and online presence', members: allUserIds, order: 0 },
      { name: 'Interior Design & Fit-out', color: '#f59e0b', description: 'Furniture, layout, flooring, ceiling, equipment setup, and overall look & feel', members: allUserIds, order: 1 },
      { name: 'Menu & Pricing', color: '#10b981', description: 'Menu research, item selection, tier pricing, seasonal menus, and dietary options', members: allUserIds, order: 2 },
      { name: 'Local Marketing', color: '#ec4899', description: 'Flyers, street signage, local partnerships, and grassroots hype building', members: allUserIds, order: 3 },
      { name: 'Branding & Identity', color: '#8b5cf6', description: 'Restaurant theme, logo, trademark, colour palette, and tagline', members: allUserIds, order: 4 },
      { name: 'Certifications & Compliance', color: '#ef4444', description: 'Food hygiene certifications, health & safety, council registrations', members: [hashmat._id], order: 5 },
      { name: 'Procurement & Supply Chain', color: '#06b6d4', description: 'Sourcing materials, suppliers, bulk ordering, and vendor relationships', members: [hashmat._id, ammir._id], order: 6 },
      { name: 'Logistics & Equipment', color: '#84cc16', description: 'Devices, delivery app integrations, POS hardware, and kitchen equipment', members: [hashmat._id, ammir._id], order: 7 },
      { name: 'Recruitment & Staffing', color: '#f97316', description: 'Hiring head chef, helpers, advertising roles, and interview timelines', members: allUserIds, order: 8 },
      { name: 'Software & Services', color: '#3b82f6', description: 'EPOS system, delivery app connections, and tech infrastructure', members: [hashmat._id], order: 9 },
      { name: 'Legal & Ethics', color: '#6366f1', description: 'Code of conduct, legal compliance, contracts, and ethical standards', members: [hashmat._id, tahir._id], order: 10 },
      { name: 'Finance & Budgeting', color: '#14b8a6', description: 'Cost tracking, discount mathematics, budgets, cash flow, and ROI planning', members: [hashmat._id], order: 11 },
    ];

    const departments: Record<string, string> = {};
    for (const d of deptData) {
      const dept = await Department.create({ ...d, project: pid });
      departments[d.name] = dept._id.toString();
    }

    // shorthand
    const D = departments;

    // ═══════════════════════════════════════════
    //  1. DIGITAL MARKETING
    // ═══════════════════════════════════════════

    await createTask({
      title: 'Create social media credentials spreadsheet',
      description: 'Excel sheet containing all social platforms, login emails, passwords, and who currently has access. Credentials will be rotated periodically.',
      department: D['Digital Marketing'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Admin', 'Credentials'],
      checklist: [
        'List all platforms (Instagram, Facebook, TikTok, X, YouTube, LinkedIn, WhatsApp Business)',
        'Record email used for each platform',
        'Record phone number linked to each',
        'Add password column (use placeholder — rotate later)',
        'Share access with all 4 team members',
        'Set reminder to rotate credentials monthly',
      ],
    });

    await createTask({
      title: 'Set up all digital accounts',
      description: 'Create official SpaceChips presence on every major platform. Use the official business email and phone number. Keep all accounts private/invisible for now — we go live together.',
      department: D['Digital Marketing'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Setup'],
    }, [
      { title: 'WhatsApp Business — set up with official business number', priority: 'high', checklist: ['Register business number', 'Set profile photo and description', 'Set business hours', 'Set up auto-reply message'] },
      { title: 'Instagram Business — official email + business number', priority: 'high', checklist: ['Create account', 'Switch to business profile', 'Add bio, profile pic, and contact info', 'Set to private for now'] },
      { title: 'YouTube channel — establish presence', priority: 'medium', checklist: ['Create channel with brand name', 'Upload banner and profile pic', 'Add description and links', 'Keep unlisted for now'] },
      { title: 'LinkedIn page — official email and number', priority: 'medium', checklist: ['Create company page', 'Add logo and cover', 'Write company description', 'Add location: Hornchurch, East London'] },
      { title: 'X (Twitter) — official email and number', priority: 'medium', checklist: ['Create account', 'Add bio and profile pic', 'Protect tweets for now'] },
      { title: 'TikTok — official email and number', priority: 'high', checklist: ['Create business account', 'Add profile pic and bio', 'Set to private until launch'] },
      { title: 'Facebook page — official email and number', priority: 'high', checklist: ['Create Facebook Business page', 'Add all contact details', 'Set cover photo', 'Add opening hours (TBC)', 'Set to unpublished until launch'] },
    ]);

    await createTask({
      title: 'Plan content ideas and storytelling strategy',
      description: 'Develop a bank of content ideas that connect different audiences emotionally to SpaceChips. Think about narratives, not just posts.',
      department: D['Digital Marketing'], project: pid,
      priority: 'medium', status: 'todo',
      labels: ['Strategy', 'Content'],
      checklist: [
        'How families with kids connect — play area, kids meals, birthday parties',
        'How elderly customers connect — comfort food, calm atmosphere, familiar dishes',
        'How school children connect — affordable meal deals, after-school specials, bus route proximity',
        'How young professionals connect — quick lunches, loyalty app, late-night deals',
        'Behind-the-scenes kitchen stories — chef journey, recipe origins',
        'Community stories — local Hornchurch events, sponsorships',
        'Seasonal hooks — summer BBQ, football season match-day menus, Ramadan specials',
      ],
    });

    await createTask({
      title: 'Plan influencer outreach strategy',
      description: 'Identify and reach out to local food influencers, micro-influencers in East London, and food bloggers for launch boosting.',
      department: D['Digital Marketing'], project: pid,
      priority: 'medium', status: 'backlog',
      labels: ['Influencers'],
      checklist: [
        'Research East London food influencers on Instagram and TikTok',
        'Create a shortlist of 15-20 influencers with follower counts and engagement rates',
        'Draft outreach DM/email template',
        'Decide on offer: free meal, review deal, or paid collab',
        'Set timeline: approach 4 weeks before launch',
        'Track responses and confirm dates',
      ],
    });

    await createTask({
      title: 'Plan loyalty program (potentially with TikTech)',
      description: 'Design a loyalty/rewards program. Explore cross-promotion with TikTech shops — customers who visit TikTech get SpaceChips discounts and vice versa.',
      department: D['Digital Marketing'], project: pid,
      priority: 'medium', status: 'backlog',
      labels: ['Loyalty', 'TikTech'],
      checklist: [
        'Research loyalty program models (points, stamp card, digital app)',
        'Define reward tiers — what do customers earn?',
        'Explore TikTech cross-promotion: spend at TikTech, get SpaceChips voucher',
        'Decide: physical stamp card vs digital (QR code based)',
        'Design the loyalty card/branding',
        'Plan launch: introduce loyalty from day one or week two?',
      ],
    });

    await createTask({
      title: 'Create content posting schedule spreadsheet',
      description: 'Master spreadsheet tracking what to post, when, on which platform, who is responsible, and status. Update status to "done" after each post.',
      department: D['Digital Marketing'], project: pid,
      priority: 'medium', status: 'todo',
      labels: ['Content Calendar'],
      checklist: [
        'Create sheet with columns: Date, Time, Platform, Content Type, Caption/Description, Media Link, Assigned To, Status',
        'Pre-fill with first 2 weeks of content plan',
        'Colour-code by platform',
        'Share with all team members',
        'Set up weekly review to update',
      ],
    });

    await createTask({
      title: 'Create full posting chart — what, when, where',
      description: 'Complete content calendar with pre-decided dates, times, platforms, and content types. Each post should be planned before it goes live.',
      department: D['Digital Marketing'], project: pid,
      priority: 'medium', status: 'backlog',
      labels: ['Content Calendar'],
      checklist: [
        'Define posting frequency per platform (e.g., Instagram 4x/week, TikTok 3x/week)',
        'Set optimal posting times per platform based on UK audience data',
        'Create content themes for each day (Motivation Monday, Foodie Friday, etc.)',
        'Plan at least 1 month of content in advance',
        'Include launch countdown posts',
        'Include post-launch daily specials and behind-the-scenes',
      ],
    });

    await createTask({
      title: 'Build pre-launch hype plan',
      description: 'Strategy to create buzz before the doors open. Think teaser campaigns, countdowns, local excitement, soft-launch invite list.',
      department: D['Digital Marketing'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Launch'],
      checklist: [
        'Teaser posts: "Something is coming to Hornchurch..."',
        'Construction/fit-out progress posts (time-lapse, BTS)',
        'Countdown series: 30 days, 14 days, 7 days, 3 days, 1 day',
        'Soft-launch invite list: friends, family, local influencers',
        'Opening day promotion: free side dish / drink with first order',
        '"Guess the menu" interactive stories on Instagram',
        'Partner with local Hornchurch community pages for shoutouts',
      ],
    });

    await createTask({
      title: 'Create seasonal campaign plans — Summer & Football',
      description: 'Pre-plan content and promotions for summer season and football match days. Have creatives and copy ready upfront.',
      department: D['Digital Marketing'], project: pid,
      priority: 'low', status: 'backlog',
      labels: ['Seasonal'],
      checklist: [
        'Summer menu highlight posts',
        'Ice-cold drinks and shakes promotions',
        'Football match-day meal deals (watch and eat)',
        'World Cup / Euros themed posts if applicable',
        'Outdoor seating vibes (if applicable)',
        'School holiday family deals',
      ],
    });

    // ═══════════════════════════════════════════
    //  2. INTERIOR DESIGN & FIT-OUT
    // ═══════════════════════════════════════════

    await createTask({
      title: 'Decide furniture — tables, chairs, seating plan',
      description: 'Determine exactly how many tables, chairs, and bench seats are needed. Consider capacity, comfort, spacing regulations, and accessibility.',
      department: D['Interior Design & Fit-out'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Furniture'],
      checklist: [
        'Measure restaurant floor space',
        'Calculate maximum seating capacity (fire regulations)',
        'Decide table types: 2-seater, 4-seater, 6-seater ratio',
        'Choose chair style (stackable? padded? fixed?)',
        'Kids seating — high chairs, booster seats quantity',
        'Counter/bar seating if applicable',
        'Outdoor seating plan if space available',
        'Get quotes from 3+ furniture suppliers',
      ],
    });

    await createTask({
      title: 'Design interior layout — furniture placement',
      description: 'Create a floor plan showing exactly where every table, chair, counter, POS terminal, kitchen hatch, and entrance/exit will be.',
      department: D['Interior Design & Fit-out'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Layout'],
      checklist: [
        'Create floor plan (to scale) with measurements',
        'Kitchen and service counter placement',
        'Customer seating zones',
        'Entrance, exit, and emergency routes',
        'Washroom access path',
        'POS counter and collection point',
        'Queue/waiting area',
        'Storage and staff area',
      ],
    });

    await createTask({
      title: 'Design colour theme — aesthetic for all ages',
      description: 'Colour scheme that is visually striking, memorable, photo-worthy, and appeals equally to kids, teens, families, and older customers. Must be Instagrammable.',
      department: D['Interior Design & Fit-out'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Design', 'Theme'],
      checklist: [
        'Research restaurant colour psychology',
        'Create 3 mood boards with different palettes',
        'Ensure it works with SpaceChips branding/logo',
        'Kid-friendly elements: wall art, playful touches, feature wall',
        'Sophisticated enough for adult diners — not a playpen',
        'Lighting plan: warm, inviting, adjustable for day/evening',
        'Feature wall for Instagram photos — selfie spot',
        'Present options to team and vote',
      ],
    });

    await createTask({
      title: 'Get flooring done',
      description: 'Complete restaurant flooring — must be durable, easy to clean, slip-resistant, and match the design theme.',
      department: D['Interior Design & Fit-out'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Construction'],
      checklist: [
        'Choose flooring material (vinyl, tile, epoxy?)',
        'Get 3 quotes from flooring contractors',
        'Confirm colour/pattern matches theme',
        'Schedule installation date',
        'Inspect and sign off',
      ],
    });

    await createTask({
      title: 'Get ceiling done',
      description: 'Ceiling finish — could include lighting fixtures, drop ceiling panels, exposed ceiling with paint, or feature elements.',
      department: D['Interior Design & Fit-out'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Construction'],
      checklist: [
        'Decide ceiling style',
        'Light fixture placement plan',
        'Ventilation/extraction duct covers',
        'Get quotes and schedule work',
        'Inspect and sign off',
      ],
    });

    await createTask({
      title: 'Full interior deep clean',
      description: 'Professional deep clean of entire interior before any furniture goes in — post-construction clean.',
      department: D['Interior Design & Fit-out'], project: pid,
      priority: 'medium', status: 'backlog',
      labels: ['Cleaning'],
      checklist: [
        'Hire professional cleaning team',
        'Kitchen deep clean and degrease',
        'Washroom sanitisation',
        'Windows, walls, and surfaces',
        'Floor polish/seal after cleaning',
      ],
    });

    await createTask({
      title: 'Set up all kitchen and service equipment',
      description: 'Install and test all kitchen equipment — fryers, grills, fridges, freezers, prep stations, POS terminal, display screens.',
      department: D['Interior Design & Fit-out'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Equipment'],
      checklist: [
        'Inventory all equipment needed',
        'Install cooking equipment',
        'Install refrigeration and freezer units',
        'Set up prep stations and shelving',
        'POS terminal and card machines',
        'Test all electrical connections',
        'Gas safety check and certificate',
      ],
    });

    await createTask({
      title: 'Fix any leaks and plumbing issues',
      description: 'Inspect and fix all plumbing — washrooms, kitchen sinks, drains, water heater. No leaks allowed.',
      department: D['Interior Design & Fit-out'], project: pid,
      priority: 'urgent', status: 'todo',
      labels: ['Maintenance'],
      checklist: [
        'Inspect all washroom plumbing',
        'Check kitchen sinks and drainage',
        'Hot water system working',
        'No leaking pipes, taps, or joints',
        'Drainage runs freely — no blockages',
        'Plumber sign-off',
      ],
    });

    // ═══════════════════════════════════════════
    //  3. MENU & PRICING
    // ═══════════════════════════════════════════

    await createTask({
      title: 'Research Hornchurch competitors — menus and prices',
      description: 'Visit or research every competing restaurant, takeaway, and fast food outlet in Hornchurch. Document their menu items, prices, portion sizes, and USP.',
      department: D['Menu & Pricing'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Research'],
      checklist: [
        'List all competitors within 1-mile radius',
        'Collect their menus (photos, screenshots, Deliveroo/UberEats)',
        'Note price ranges for similar items',
        'Identify what they do well and where they lack',
        'Find gaps in the market — what nobody is offering',
        'Create comparison spreadsheet',
      ],
    });

    await createTask({
      title: 'Research most popular running items in the area',
      description: 'What do people in Hornchurch actually order the most? Burgers, chicken, kebabs, pizza? What delivery apps show as trending?',
      department: D['Menu & Pricing'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Research'],
      checklist: [
        'Check Deliveroo, UberEats, JustEat trending in Hornchurch',
        'Look at Google reviews — what do people praise?',
        'Survey friends/family in the area',
        'Identify top 10 most ordered dish types',
        'Note which cuisines are underserved',
      ],
    });

    await createTask({
      title: 'Research Hornchurch demographics and footfall patterns',
      description: 'Deep dive into who lives, works, and passes through Hornchurch. School timings, bus routes, commuter patterns — everything that determines when people eat and what they can afford.',
      department: D['Menu & Pricing'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Research', 'Demographics'],
      checklist: [
        'Population demographics: age groups, income levels, family sizes',
        'School locations and their dismissal times',
        'Bus routes passing near the restaurant and their schedules',
        'Train station proximity and peak commuter times',
        'Lunchtime office worker patterns',
        'Weekend vs weekday footfall differences',
        'Evening economy — pub and entertainment crowd',
        'Determine optimal restaurant operating hours based on all data',
      ],
    });

    await createTask({
      title: 'Design 4-tier menu pricing structure',
      description: 'Tier 1: Special & rare premium items. Tier 2: Balanced mid-range for both classes. Tier 3: Budget-friendly for students and daily workers. Tier 4: Meal deals, group bundles, midnight specials.',
      department: D['Menu & Pricing'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Pricing', 'Core'],
    }, [
      { title: 'Tier 1 — Premium & Signature items', priority: 'high', checklist: ['Define 5-8 signature dishes', 'Price at premium (margin target: 70%+)', 'These are the "only at SpaceChips" dishes', 'Photo-worthy presentation'] },
      { title: 'Tier 2 — Mid-range crowd pleasers', priority: 'high', checklist: ['Define 10-15 core menu items', 'Price competitively with area average', 'Must appeal to both working professionals and families', 'Margin target: 60-65%'] },
      { title: 'Tier 3 — Student & budget-friendly options', priority: 'high', checklist: ['Define 8-10 affordable items', 'Must be genuinely cheap (under £5-6)', 'Target school students and daily workers', 'Smaller portions, lower cost ingredients', 'Margin target: 55%+'] },
      { title: 'Tier 4 — Meal deals, bundles & midnight specials', priority: 'high', checklist: ['Group meal deals (family, couple, mates)', 'Combo deals: main + side + drink', 'Midnight/late-night special menu (after 10pm)', 'Lunchtime express deal (12-2pm)', 'Student meal deal with valid ID', 'Calculate break-even on each deal'] },
    ]);

    await createTask({
      title: 'Plan kids menu',
      description: 'Dedicated kids section — smaller portions, fun names, healthy options available, and affordable for parents.',
      department: D['Menu & Pricing'], project: pid,
      priority: 'medium', status: 'todo',
      labels: ['Menu'],
      checklist: [
        'Define 5-6 kids items',
        'Fun names and presentation',
        'Include at least 1-2 healthier options',
        'Price point: under £4',
        'Optional: kids activity placemat / colouring sheet',
      ],
    });

    await createTask({
      title: 'Plan seasonal menus — winter and summer',
      description: 'Seasonal menu variations. Comfort food and hot drinks for winter. Light salads, cold drinks, and ice cream for summer.',
      department: D['Menu & Pricing'], project: pid,
      priority: 'low', status: 'backlog',
      labels: ['Seasonal'],
      checklist: [
        'Winter items: soups, loaded fries, hot chocolate, chai',
        'Summer items: fresh salads, grilled items, frozen desserts',
        'Decide: full menu swap or just add seasonal specials?',
        'Pricing consistent with tier structure',
      ],
    });

    await createTask({
      title: 'Design juices, shakes & desserts section',
      description: 'Full drinks and desserts menu — fresh juices, milkshakes, smoothies, desserts. This is a high-margin category.',
      department: D['Menu & Pricing'], project: pid,
      priority: 'medium', status: 'todo',
      labels: ['Menu', 'Beverages'],
      checklist: [
        'Fresh juice options (mango, orange, mixed berry, etc.)',
        'Milkshake menu (Oreo, Nutella, Lotus Biscoff, etc.)',
        'Smoothie options',
        'Desserts: brownies, cheesecake, sundaes, waffles',
        'Hot drinks: chai, coffee, hot chocolate',
        'Price each item with margin calculation',
        'Photography/presentation plan for social media',
      ],
    });

    await createTask({
      title: 'Plan calorie-efficient and healthier options',
      description: 'Section of the menu dedicated to calorie-conscious items — grilled options, salads, protein bowls, low-sugar drinks. To be discussed with the team.',
      department: D['Menu & Pricing'], project: pid,
      priority: 'low', status: 'backlog',
      labels: ['Health', 'Menu'],
      checklist: [
        'Research calorie counts of current menu items',
        'Identify 4-6 items that can be "lite" versions',
        'Grilled instead of fried options',
        'Salad bowl or protein bowl section',
        'Fresh juice as healthy drink option',
        'Decide: calorie labels on menu or separate healthy section?',
      ],
    });

    await createTask({
      title: 'Discount and voucher mathematics',
      description: 'Work out the exact maths behind every discount, voucher, and deal. Ensure no deal loses money. Assigned to Hashmat.',
      department: D['Menu & Pricing'], project: pid,
      priority: 'medium', status: 'todo',
      assignees: [h],
      labels: ['Finance', 'Pricing'],
      checklist: [
        'Calculate food cost for every menu item',
        'Set minimum margin per item (never below 50%)',
        'Model each deal/combo at discount price — still profitable?',
        'Loyalty program reward cost modelling',
        'Opening week promotion: what can we afford to give free?',
        'Student discount: % off or fixed price?',
        'Create master spreadsheet with all calculations',
      ],
    });

    // ═══════════════════════════════════════════
    //  4. LOCAL MARKETING
    // ═══════════════════════════════════════════

    await createTask({
      title: 'Design and distribute flyers',
      description: 'Physical flyer distribution around Hornchurch — target high-footfall areas, schools, bus stops, residential letterboxes.',
      department: D['Local Marketing'], project: pid,
      priority: 'medium', status: 'todo',
      labels: ['Print'],
      checklist: [
        'Design flyer (A5, double-sided)',
        'Include: logo, tagline, opening date, location, QR code to socials',
        'Special opening offer printed on flyer',
        'Get 2,000-5,000 copies printed',
        'Map distribution zones: high street, schools, stations, residential',
        'Assign distribution to team members',
        'Track distribution progress',
      ],
    });

    await createTask({
      title: 'Create hype through TikTech shops',
      description: 'Use TikTech retail locations as a marketing channel — flyers at tills, verbal recommendations, cross-promo posters, loyalty tie-in.',
      department: D['Local Marketing'], project: pid,
      priority: 'medium', status: 'todo',
      labels: ['TikTech', 'Cross-promo'],
      checklist: [
        'Design SpaceChips counter display for TikTech shops',
        'Print flyers/cards for TikTech tills',
        'Brief TikTech staff to mention SpaceChips to customers',
        'Cross-promotion voucher: TikTech receipt = 10% off at SpaceChips?',
        'SpaceChips receipt = TikTech accessory discount?',
      ],
    });

    await createTask({
      title: 'Street signage and banners',
      description: 'Physical signs on streets near the restaurant — directional signs, A-boards, window vinyls, and a proper fascia sign.',
      department: D['Local Marketing'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Signage'],
      checklist: [
        'Design main fascia sign for restaurant front',
        'Get quotes for sign manufacturing and installation',
        'A-board / pavement sign for outside',
        'Window vinyl: menu highlights, opening hours, socials',
        'Check Havering council regulations for outdoor signage',
        'Directional signs if restaurant is off main road',
      ],
    });

    await createTask({
      title: 'Additional local marketing ideas',
      description: 'Brainstorm and execute more grassroots marketing tactics for Hornchurch and surrounding areas.',
      department: D['Local Marketing'], project: pid,
      priority: 'low', status: 'backlog',
      labels: ['Ideas'],
      checklist: [
        'Partner with local schools for event catering',
        'Sponsor a local kids football team — shirt logo',
        'Business card drops at local offices and gyms',
        'Car magnet/sticker for delivery vehicles',
        'Community noticeboard posters',
        'Local newspaper ad or editorial feature',
        'Hornchurch Facebook groups — announce opening',
      ],
    });

    // ═══════════════════════════════════════════
    //  5. BRANDING & IDENTITY
    // ═══════════════════════════════════════════

    await createTask({
      title: 'Research colour themes and brand meaning',
      description: 'Study the psychology behind restaurant colours, what works for fast-casual, and what SpaceChips should feel like. Simplicity of name, logo, and tagline.',
      department: D['Branding & Identity'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Research', 'Brand'],
      checklist: [
        'Research colour psychology for restaurants (red = appetite, yellow = happiness, etc.)',
        'Study 10 successful restaurant brands and their palettes',
        'Define SpaceChips brand personality: fun, bold, affordable, community',
        'Tagline brainstorm — 10 options minimum',
        'Name analysis: SpaceChips — cosmic, fun, chips/food link, memorable',
        'Present findings to team',
      ],
    });

    await createTask({
      title: 'Design complete brand plan — Gantt chart',
      description: 'Full project plan (Gantt chart style) for completing the entire brand identity — from research through to final assets. Every step and deadline listed.',
      department: D['Branding & Identity'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Planning'],
      checklist: [
        'Step 1: Research and mood boards (Week 1)',
        'Step 2: Logo concepts — 3 directions (Week 2)',
        'Step 3: Team review and feedback (Week 2)',
        'Step 4: Final logo selection and refinement (Week 3)',
        'Step 5: Colour palette, typography, brand guide (Week 3)',
        'Step 6: Tagline finalisation (Week 3)',
        'Step 7: Apply to all touchpoints: menu, signage, packaging, socials (Week 4)',
        'Step 8: Trademark registration (Week 4)',
        'Create Gantt chart or timeline in spreadsheet',
      ],
    });

    // ═══════════════════════════════════════════
    //  6. CERTIFICATIONS & COMPLIANCE
    // ═══════════════════════════════════════════

    await createTask({
      title: 'Level 3 Food Hygiene Certificate',
      description: 'Mandatory Level 3 Food Hygiene and Safety certification — required for the person supervising food operations. Assigned to Hashmat.',
      department: D['Certifications & Compliance'], project: pid,
      priority: 'urgent', status: 'todo',
      assignees: [h],
      labels: ['Mandatory', 'Certification'],
      checklist: [
        'Find accredited Level 3 Food Hygiene course',
        'Book course date',
        'Complete coursework and exam',
        'Receive certificate',
        'Display certificate in restaurant (legal requirement)',
        'Register food business with Havering Council',
      ],
    });

    await createTask({
      title: 'Register food business with local authority',
      description: 'You must register the food business with the London Borough of Havering at least 28 days before opening. Free to do.',
      department: D['Certifications & Compliance'], project: pid,
      priority: 'urgent', status: 'todo',
      assignees: [h],
      labels: ['Mandatory', 'Legal'],
      checklist: [
        'Complete food business registration form on Havering Council website',
        'Submit at least 28 days before planned opening',
        'Prepare for initial Environmental Health Officer visit',
        'HACCP food safety plan ready before inspection',
      ],
    });

    // ═══════════════════════════════════════════
    //  7. PROCUREMENT & SUPPLY CHAIN
    // ═══════════════════════════════════════════

    await createTask({
      title: 'Research materials, ingredients, and supplier sources',
      description: 'Find reliable suppliers for all food ingredients, packaging, cleaning products, and disposables. Assigned to Ammir.',
      department: D['Procurement & Supply Chain'], project: pid,
      priority: 'high', status: 'todo',
      assignees: [a],
      labels: ['Research', 'Suppliers'],
      checklist: [
        'Meat suppliers — halal, quality, bulk pricing',
        'Vegetable and fresh produce — local vs wholesale market',
        'Bread, buns, wraps supplier',
        'Sauces, spices, oils — bulk supplier',
        'Packaging: takeaway boxes, bags, cups, cutlery',
        'Cleaning supplies and chemicals',
        'Napkins, tissues, kitchen roll',
        'Get 3 quotes per category and compare',
        'Negotiate credit terms / payment schedules',
      ],
    });

    // ═══════════════════════════════════════════
    //  8. LOGISTICS & EQUIPMENT
    // ═══════════════════════════════════════════

    await createTask({
      title: 'Research all devices and equipment needed',
      description: 'Complete list of every electronic device and piece of equipment the restaurant needs — kitchen, front-of-house, and back-office.',
      department: D['Logistics & Equipment'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Equipment'],
      checklist: [
        'EPOS till system / tablet',
        'Card payment terminals',
        'Kitchen display screen (KDS)',
        'Printer for receipts and order tickets',
        'Tablet for delivery app orders',
        'CCTV system',
        'Wi-Fi router (customer and staff)',
        'Sound system / speakers',
        'Digital menu board if applicable',
      ],
    });

    await createTask({
      title: 'Connect with delivery apps',
      description: 'Get SpaceChips listed on all major food delivery platforms. Arrange for tablets, commission negotiations, and menu upload.',
      department: D['Logistics & Equipment'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Delivery', 'Integrations'],
      checklist: [
        'Apply to Deliveroo',
        'Apply to UberEats',
        'Apply to JustEat',
        'Negotiate commission rates with each',
        'Upload menu and photos to each platform',
        'Get delivery tablets set up',
        'Test order flow end-to-end',
        'Plan: do we do our own delivery too?',
      ],
    });

    // ═══════════════════════════════════════════
    //  9. RECRUITMENT & STAFFING
    // ═══════════════════════════════════════════

    await createTask({
      title: 'Advertise roles on job platforms',
      description: 'Post job listings for all roles on Indeed, LinkedIn, TotalJobs, and the SpaceChips Facebook page.',
      department: D['Recruitment & Staffing'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Hiring'],
      checklist: [
        'Write job description for Head Chef',
        'Write job description for Kitchen Helpers (2-3)',
        'Post on Indeed',
        'Post on LinkedIn',
        'Post on TotalJobs',
        'Post on Facebook page',
        'Share in local Hornchurch community groups',
        'Set application deadline',
      ],
    });

    await createTask({
      title: 'Set recruitment timeline',
      description: 'Define clear deadlines: when to advertise, interview, offer, and have staff trained and ready.',
      department: D['Recruitment & Staffing'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Planning'],
      checklist: [
        'Week 1: Post all job ads',
        'Week 2-3: Review applications and shortlist',
        'Week 3-4: Interview candidates',
        'Week 4: Send offers to selected candidates',
        'Week 5: Staff start — training period begins',
        'Week 6: Staff fully trained before opening day',
      ],
    });

    await createTask({
      title: 'Hire professional head chef',
      description: 'One experienced head chef who can lead the kitchen, maintain consistency, manage helpers, and handle pressure during busy periods.',
      department: D['Recruitment & Staffing'], project: pid,
      priority: 'urgent', status: 'todo',
      labels: ['Key Hire'],
      checklist: [
        'Define experience requirements (3+ years, cuisine type)',
        'Salary range research for Hornchurch area',
        'Shortlist 5-10 candidates',
        'Conduct trial shift for top 2-3',
        'Check references',
        'Make offer and confirm start date',
      ],
    });

    await createTask({
      title: 'Hire 2-3 kitchen helpers',
      description: 'Supporting kitchen staff — prep, cleaning, assisting the head chef, packaging orders.',
      department: D['Recruitment & Staffing'], project: pid,
      priority: 'high', status: 'todo',
      labels: ['Hiring'],
      checklist: [
        'Define role requirements',
        'Part-time or full-time?',
        'Interview top candidates',
        'Basic food hygiene certificate required (Level 2)',
        'Confirm start dates aligned with training period',
      ],
    });

    // ═══════════════════════════════════════════
    //  10. SOFTWARE & SERVICES
    // ═══════════════════════════════════════════

    await createTask({
      title: 'Complete EPOS system for restaurant',
      description: 'Full electronic point-of-sale system — order taking, payment processing, receipt printing, kitchen display integration, sales reporting. Assigned to Hashmat.',
      department: D['Software & Services'], project: pid,
      priority: 'high', status: 'todo',
      assignees: [h],
      labels: ['EPOS', 'Core'],
      checklist: [
        'Decide: build custom (your POS v2 project) or buy off-shelf?',
        'If custom: ensure menu management, order flow, payment integration',
        'If off-shelf: compare iZettle, Square, Clover, Lightspeed',
        'Card machine integration',
        'Kitchen display screen integration',
        'Receipt printer setup',
        'Daily sales reporting',
        'Cash drawer integration',
        'Staff login/out tracking',
      ],
    });

    await createTask({
      title: 'Connect EPOS to delivery apps and online ordering',
      description: 'Integrate the EPOS system with Deliveroo, UberEats, JustEat so all orders come into one system. Avoid managing 4 tablets separately.',
      department: D['Software & Services'], project: pid,
      priority: 'high', status: 'backlog',
      assignees: [h],
      labels: ['EPOS', 'Integration'],
      checklist: [
        'Research aggregators: Deliverect, Ordermark, HubRise',
        'Or: direct API integration if using custom EPOS',
        'All delivery orders print to same kitchen printer',
        'Unified order screen for staff',
        'Test with mock orders before going live',
      ],
    });

    // ═══════════════════════════════════════════
    //  11. LEGAL & ETHICS
    // ═══════════════════════════════════════════

    await createTask({
      title: 'Create complete code of conduct for restaurant',
      description: 'Formal code of conduct document covering staff behaviour, food handling standards, customer service expectations, hygiene rules, and disciplinary process. Assigned to Tahir.',
      department: D['Legal & Ethics'], project: pid,
      priority: 'medium', status: 'todo',
      assignees: [t],
      labels: ['Policy', 'Document'],
      checklist: [
        'Introduction and company values',
        'Dress code and personal hygiene standards',
        'Food handling and preparation rules',
        'Customer interaction standards',
        'Phone and social media policy during work',
        'Health and safety responsibilities',
        'Absence and lateness policy',
        'Disciplinary procedure',
        'Grievance process',
        'Equal opportunity and anti-discrimination',
        'Confidentiality (recipes, pricing, customer data)',
        'Sign-off page for each staff member',
      ],
    });

    // ═══════════════════════════════════════════
    //  12. FINANCE & BUDGETING
    // ═══════════════════════════════════════════

    await createTask({
      title: 'Create master budget and cost tracker',
      description: 'Central spreadsheet tracking all costs: fit-out, equipment, stock, marketing, salaries, rent, utilities. Know exactly where every pound goes.',
      department: D['Finance & Budgeting'], project: pid,
      priority: 'high', status: 'todo',
      assignees: [h],
      labels: ['Finance', 'Core'],
      checklist: [
        'List all cost categories',
        'One-time costs: fit-out, equipment, signage, branding',
        'Recurring costs: rent, utilities, salaries, stock, insurance',
        'Marketing budget allocation',
        'Emergency fund / contingency (10-15% of total)',
        'Revenue projections: pessimistic, realistic, optimistic',
        'Break-even analysis',
        'Monthly cash flow forecast for first 6 months',
      ],
    });

    // ─── Count what we created ───
    const taskCount = await Task.countDocuments({ project: pid });
    const deptCount = Object.keys(departments).length;

    return NextResponse.json({
      success: true,
      message: `SpaceChips Restaurant seeded successfully!`,
      stats: {
        project: project.name,
        departments: deptCount,
        totalTasks: taskCount,
        departmentList: Object.keys(departments),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Seed failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
