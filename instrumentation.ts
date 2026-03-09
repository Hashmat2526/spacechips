export async function register() {
  // Only run on server (not edge runtime)
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await autoSeed();
  }
}

async function autoSeed() {
  try {
    const mongoose = (await import('mongoose')).default;
    const bcrypt = (await import('bcryptjs')).default;

    const MONGODB_URI = process.env.MONGODB_URI;
    if (!MONGODB_URI) {
      console.log('[AutoSeed] No MONGODB_URI — skipping seed');
      return;
    }

    await mongoose.connect(MONGODB_URI, { bufferCommands: false });
    console.log('[AutoSeed] Connected to MongoDB');

    // ─── Register models inline (instrumentation runs before app modules) ───
    const UserSchema = new mongoose.Schema({
      name: String,
      email: { type: String, unique: true },
      password: String,
      role: { type: String, default: 'user' },
      avatar: String,
      isActive: { type: Boolean, default: true },
    }, { timestamps: true });

    const BoardColumnSchema = new mongoose.Schema({
      key: String, label: String, color: String, bg: String, order: Number,
    });

    const ProjectSchema = new mongoose.Schema({
      name: String, description: String, color: String, icon: String,
      owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      status: { type: String, default: 'active' },
    }, { timestamps: true });

    const DepartmentSchema = new mongoose.Schema({
      name: String, description: String, color: String,
      project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
      lead: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      columns: [BoardColumnSchema],
      order: Number,
    }, { timestamps: true });

    const ChecklistItemSchema = new mongoose.Schema({
      text: String, completed: { type: Boolean, default: false },
      completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      completedAt: Date,
    });

    const TaskSchema = new mongoose.Schema({
      title: String, description: String,
      department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
      project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
      parentTask: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
      assignees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      status: { type: String, default: 'todo' },
      priority: { type: String, default: 'medium' },
      dueDate: Date, startDate: Date,
      labels: [String],
      checklist: [ChecklistItemSchema],
      attachments: [{ filename: String, originalName: String, mimetype: String, size: Number, path: String, uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, uploadedAt: Date }],
      order: Number,
      completedAt: Date,
    }, { timestamps: true });

    const User = mongoose.models.User || mongoose.model('User', UserSchema);
    const Project = mongoose.models.Project || mongoose.model('Project', ProjectSchema);
    const Department = mongoose.models.Department || mongoose.model('Department', DepartmentSchema);
    const Task = mongoose.models.Task || mongoose.model('Task', TaskSchema);

    // ═══════════════════════════════════
    //  STEP 1: Seed Users (if needed)
    // ═══════════════════════════════════
    const seedUsers = [
      { name: 'Hashmat Ali', email: 'hashmat@spacechips.com', password: 'admin123', role: 'admin' },
      { name: 'Fazan Siddiq', email: 'fazan@spacechips.com', password: 'user123', role: 'user' },
      { name: 'Tahir Ejaz', email: 'tahir@spacechips.com', password: 'user123', role: 'user' },
      { name: 'Ammir Ejaz', email: 'ammir@spacechips.com', password: 'user123', role: 'user' },
    ];

    const existingUserCount = await User.countDocuments();
    if (existingUserCount === 0) {
      console.log('[AutoSeed] No users found — seeding 4 users...');
      for (const u of seedUsers) {
        const hashed = await bcrypt.hash(u.password, 12);
        await User.create({ ...u, password: hashed });
      }
      console.log('[AutoSeed] ✓ Users seeded');
    } else {
      console.log(`[AutoSeed] Users already exist (${existingUserCount}) — skipping`);
    }

    // ═══════════════════════════════════
    //  STEP 2: Seed SpaceChips (if needed)
    // ═══════════════════════════════════
    const existingProject = await Project.findOne({ name: 'SpaceChips Restaurant' });
    if (existingProject) {
      console.log('[AutoSeed] SpaceChips Restaurant already exists — skipping');
      await mongoose.disconnect();
      return;
    }

    console.log('[AutoSeed] Seeding SpaceChips Restaurant...');

    const hashmat = await User.findOne({ email: 'hashmat@spacechips.com' });
    const fazan = await User.findOne({ email: 'fazan@spacechips.com' });
    const tahir = await User.findOne({ email: 'tahir@spacechips.com' });
    const ammir = await User.findOne({ email: 'ammir@spacechips.com' });

    if (!hashmat || !fazan || !tahir || !ammir) {
      console.log('[AutoSeed] Users not found — cannot seed restaurant');
      await mongoose.disconnect();
      return;
    }

    const allIds = [hashmat._id, fazan._id, tahir._id, ammir._id];
    const h = hashmat._id;
    const t = tahir._id;
    const a = ammir._id;

    const DEFAULT_COLS = [
      { key: 'backlog', label: 'Backlog', color: '#9ba3be', bg: '#f1f3f9', order: 0 },
      { key: 'todo', label: 'To Do', color: '#4263eb', bg: '#edf2ff', order: 1 },
      { key: 'in_progress', label: 'In Progress', color: '#087f5b', bg: '#e6fcf5', order: 2 },
      { key: 'review', label: 'Review', color: '#e67700', bg: '#fff9db', order: 3 },
      { key: 'done', label: 'Done', color: '#087f5b', bg: '#d3f9d8', order: 4 },
    ];

    // Create project
    const project = await Project.create({
      name: 'SpaceChips Restaurant',
      description: 'Full restaurant launch in Hornchurch, East London — menu, interior, staffing, marketing, operations, and everything in between.',
      color: '#f43f5e',
      owner: h,
      members: allIds,
      status: 'active',
    });
    const pid = project._id;

    // ─── Create departments ───
    const deptDefs = [
      { name: 'Digital Marketing', color: '#4c6ef5', description: 'Social media, content strategy, influencer outreach, and online presence', members: allIds, order: 0 },
      { name: 'Interior Design & Fit-out', color: '#f59e0b', description: 'Furniture, layout, flooring, ceiling, equipment setup, and overall look & feel', members: allIds, order: 1 },
      { name: 'Menu & Pricing', color: '#10b981', description: 'Menu research, item selection, tier pricing, seasonal menus, and dietary options', members: allIds, order: 2 },
      { name: 'Local Marketing', color: '#ec4899', description: 'Flyers, street signage, local partnerships, and grassroots hype building', members: allIds, order: 3 },
      { name: 'Branding & Identity', color: '#8b5cf6', description: 'Restaurant theme, logo, trademark, colour palette, and tagline', members: allIds, order: 4 },
      { name: 'Certifications & Compliance', color: '#ef4444', description: 'Food hygiene certifications, health & safety, council registrations', members: [h], order: 5 },
      { name: 'Procurement & Supply Chain', color: '#06b6d4', description: 'Sourcing materials, suppliers, bulk ordering, and vendor relationships', members: [h, a], order: 6 },
      { name: 'Logistics & Equipment', color: '#84cc16', description: 'Devices, delivery app integrations, POS hardware, and kitchen equipment', members: [h, a], order: 7 },
      { name: 'Recruitment & Staffing', color: '#f97316', description: 'Hiring head chef, helpers, advertising roles, and interview timelines', members: allIds, order: 8 },
      { name: 'Software & Services', color: '#3b82f6', description: 'EPOS system, delivery app connections, and tech infrastructure', members: [h], order: 9 },
      { name: 'Legal & Ethics', color: '#6366f1', description: 'Code of conduct, legal compliance, contracts, and ethical standards', members: [h, t], order: 10 },
      { name: 'Finance & Budgeting', color: '#14b8a6', description: 'Cost tracking, discount mathematics, budgets, cash flow, and ROI planning', members: [h], order: 11 },
    ];

    const D: Record<string, typeof pid> = {};
    for (const d of deptDefs) {
      const dept = await Department.create({ ...d, project: pid, columns: DEFAULT_COLS });
      D[d.name] = dept._id;
    }

    // ─── Helper ───
    type CL = string[];
    type Sub = { title: string; description?: string; status?: string; priority?: string; assignees?: typeof pid[]; checklist?: CL; labels?: string[] };

    const T = async (
      dept: string,
      title: string,
      opts: { desc?: string; status?: string; priority?: string; assignees?: typeof pid[]; labels?: CL; checklist?: CL },
      subtasks?: Sub[]
    ) => {
      const task = await Task.create({
        title, description: opts.desc, department: D[dept], project: pid,
        status: opts.status || 'todo', priority: opts.priority || 'medium',
        assignees: opts.assignees || [], createdBy: h,
        labels: opts.labels || [],
        checklist: (opts.checklist || []).map(text => ({ text, completed: false })),
        order: 0,
      });
      if (subtasks) {
        for (let i = 0; i < subtasks.length; i++) {
          const s = subtasks[i];
          await Task.create({
            title: s.title, description: s.description, department: D[dept], project: pid,
            status: s.status || 'todo', priority: s.priority || opts.priority || 'medium',
            assignees: s.assignees || opts.assignees || [], createdBy: h,
            labels: s.labels || opts.labels || [], parentTask: task._id,
            checklist: (s.checklist || []).map(text => ({ text, completed: false })),
            order: i,
          });
        }
      }
    };

    // ═══════════════════════════════════════════════════════════════
    //  DIGITAL MARKETING (9 tasks)
    // ═══════════════════════════════════════════════════════════════

    await T('Digital Marketing', 'Create social media credentials spreadsheet', {
      desc: 'Excel sheet with all platforms, login emails, passwords, and access. Credentials rotated periodically.',
      priority: 'high', labels: ['Admin', 'Credentials'],
      checklist: ['List all platforms (Instagram, Facebook, TikTok, X, YouTube, LinkedIn, WhatsApp Business)', 'Record email used for each', 'Record phone number linked', 'Add password column (rotate later)', 'Share access with all 4 team members', 'Set reminder to rotate credentials monthly'],
    });

    await T('Digital Marketing', 'Set up all digital accounts', {
      desc: 'Official SpaceChips presence on every platform. Use official business email and phone. Keep invisible until launch.',
      priority: 'high', labels: ['Setup'],
    }, [
      { title: 'WhatsApp Business — official business number', priority: 'high', checklist: ['Register business number', 'Set profile photo and description', 'Set business hours', 'Auto-reply message'] },
      { title: 'Instagram Business — official email + number', priority: 'high', checklist: ['Create account', 'Switch to business profile', 'Bio, profile pic, contact info', 'Set to private for now'] },
      { title: 'YouTube channel — establish presence', priority: 'medium', checklist: ['Create channel', 'Upload banner and profile pic', 'Add description and links', 'Keep unlisted'] },
      { title: 'LinkedIn page — official email and number', priority: 'medium', checklist: ['Create company page', 'Add logo and cover', 'Company description', 'Location: Hornchurch'] },
      { title: 'X (Twitter) — official email and number', priority: 'medium', checklist: ['Create account', 'Bio and profile pic', 'Protect tweets for now'] },
      { title: 'TikTok — official email and number', priority: 'high', checklist: ['Create business account', 'Profile pic and bio', 'Private until launch'] },
      { title: 'Facebook page — official email and number', priority: 'high', checklist: ['Create Business page', 'All contact details', 'Cover photo', 'Opening hours TBC', 'Unpublished until launch'] },
    ]);

    await T('Digital Marketing', 'Plan content ideas and storytelling strategy', {
      desc: 'Content bank connecting different audiences emotionally to SpaceChips.',
      priority: 'medium', labels: ['Strategy', 'Content'],
      checklist: ['Families with kids — play area, kids meals, birthday parties', 'Elderly customers — comfort food, calm atmosphere', 'School children — affordable deals, after-school specials, bus route proximity', 'Young professionals — quick lunches, loyalty app, late-night deals', 'Behind-the-scenes kitchen stories', 'Community stories — Hornchurch events, sponsorships', 'Seasonal hooks — summer BBQ, football, Ramadan specials'],
    });

    await T('Digital Marketing', 'Plan influencer outreach strategy', {
      desc: 'Identify local food influencers in East London for launch boosting.',
      priority: 'medium', status: 'backlog', labels: ['Influencers'],
      checklist: ['Research East London food influencers on Instagram and TikTok', 'Shortlist 15-20 with engagement rates', 'Draft outreach DM/email template', 'Decide offer: free meal, review, or paid collab', 'Approach 4 weeks before launch', 'Track responses'],
    });

    await T('Digital Marketing', 'Plan loyalty program (potentially with TikTech)', {
      desc: 'Rewards program. Cross-promote with TikTech — customers at TikTech get SpaceChips discounts and vice versa.',
      priority: 'medium', status: 'backlog', labels: ['Loyalty', 'TikTech'],
      checklist: ['Research models (points, stamp card, digital app)', 'Define reward tiers', 'TikTech cross-promo: spend at TikTech → SpaceChips voucher', 'Physical stamp card vs digital QR', 'Design loyalty card branding', 'Launch from day one or week two?'],
    });

    await T('Digital Marketing', 'Create content posting schedule spreadsheet', {
      desc: 'Master sheet: what to post, when, which platform, who is responsible, status. Mark done after posting.',
      priority: 'medium', labels: ['Content Calendar'],
      checklist: ['Columns: Date, Time, Platform, Content Type, Caption, Media Link, Assigned To, Status', 'Pre-fill first 2 weeks', 'Colour-code by platform', 'Share with team', 'Weekly review'],
    });

    await T('Digital Marketing', 'Create full posting chart — what, when, where', {
      desc: 'Complete content calendar with pre-decided dates, times, platforms. Every post planned before going live.',
      priority: 'medium', status: 'backlog', labels: ['Content Calendar'],
      checklist: ['Define posting frequency per platform', 'Optimal posting times per platform (UK audience)', 'Content themes per day (Motivation Monday, Foodie Friday)', 'Plan 1 month in advance', 'Include launch countdown posts', 'Post-launch: daily specials, BTS'],
    });

    await T('Digital Marketing', 'Build pre-launch hype plan', {
      desc: 'Buzz before doors open. Teasers, countdowns, soft-launch invites.',
      priority: 'high', labels: ['Launch'],
      checklist: ['Teaser posts: "Something is coming to Hornchurch..."', 'Construction progress time-lapse / BTS', 'Countdown: 30, 14, 7, 3, 1 day', 'Soft-launch invite list: friends, family, influencers', 'Opening day promo: free side/drink with first order', '"Guess the menu" interactive stories', 'Partner with Hornchurch community pages'],
    });

    await T('Digital Marketing', 'Create seasonal campaign plans — Summer & Football', {
      desc: 'Pre-plan content and promotions for summer and football match days.',
      priority: 'low', status: 'backlog', labels: ['Seasonal'],
      checklist: ['Summer menu highlights', 'Ice-cold drinks promos', 'Football match-day meal deals', 'World Cup / Euros themed posts', 'School holiday family deals'],
    });

    // ═══════════════════════════════════════════════════════════════
    //  INTERIOR DESIGN & FIT-OUT (8 tasks)
    // ═══════════════════════════════════════════════════════════════

    await T('Interior Design & Fit-out', 'Decide furniture — tables, chairs, seating plan', {
      desc: 'How many tables, chairs, bench seats. Consider capacity, comfort, spacing regs, accessibility.',
      priority: 'high', labels: ['Furniture'],
      checklist: ['Measure floor space', 'Max seating capacity (fire regs)', 'Table types: 2/4/6-seater ratio', 'Chair style (stackable? padded?)', 'Kids seating — high chairs, boosters', 'Counter/bar seating', 'Outdoor seating if space', 'Get 3+ furniture supplier quotes'],
    });

    await T('Interior Design & Fit-out', 'Design interior layout — furniture placement', {
      desc: 'Floor plan: every table, counter, POS terminal, kitchen hatch, entry/exit placement.',
      priority: 'high', labels: ['Layout'],
      checklist: ['Floor plan to scale', 'Kitchen and service counter', 'Customer seating zones', 'Entrance, exit, emergency routes', 'Washroom access path', 'POS counter and collection point', 'Queue/waiting area', 'Storage and staff area'],
    });

    await T('Interior Design & Fit-out', 'Design colour theme — aesthetic for all ages', {
      desc: 'Visually striking, memorable, Instagrammable. Appeals to kids, teens, families, and older customers equally.',
      priority: 'high', labels: ['Design', 'Theme'],
      checklist: ['Research restaurant colour psychology', 'Create 3 mood boards', 'Works with SpaceChips branding', 'Kid-friendly elements: wall art, playful touches', 'Sophisticated enough for adults', 'Lighting plan: warm, inviting, adjustable', 'Feature wall for Instagram selfie spot', 'Team vote on final palette'],
    });

    await T('Interior Design & Fit-out', 'Get flooring done', {
      desc: 'Durable, easy to clean, slip-resistant, matches theme.',
      priority: 'high', labels: ['Construction'],
      checklist: ['Choose material (vinyl, tile, epoxy?)', 'Get 3 contractor quotes', 'Confirm colour matches theme', 'Schedule installation', 'Inspect and sign off'],
    });

    await T('Interior Design & Fit-out', 'Get ceiling done', {
      priority: 'high', labels: ['Construction'],
      checklist: ['Decide ceiling style', 'Light fixture placement plan', 'Ventilation/extraction duct covers', 'Get quotes and schedule', 'Inspect and sign off'],
    });

    await T('Interior Design & Fit-out', 'Full interior deep clean', {
      desc: 'Professional post-construction deep clean before furniture goes in.',
      priority: 'medium', status: 'backlog', labels: ['Cleaning'],
      checklist: ['Hire professional cleaning team', 'Kitchen deep clean and degrease', 'Washroom sanitisation', 'Windows, walls, surfaces', 'Floor polish/seal'],
    });

    await T('Interior Design & Fit-out', 'Set up all kitchen and service equipment', {
      desc: 'Install and test fryers, grills, fridges, freezers, prep stations, POS, display screens.',
      priority: 'high', labels: ['Equipment'],
      checklist: ['Inventory all equipment needed', 'Install cooking equipment', 'Install refrigeration and freezers', 'Prep stations and shelving', 'POS terminal and card machines', 'Test all electrical', 'Gas safety check and certificate'],
    });

    await T('Interior Design & Fit-out', 'Fix any leaks and plumbing issues', {
      desc: 'Inspect and fix all plumbing — washrooms, kitchen sinks, drains, water heater.',
      priority: 'urgent', labels: ['Maintenance'],
      checklist: ['Inspect washroom plumbing', 'Kitchen sinks and drainage', 'Hot water system', 'No leaking pipes/taps/joints', 'Drainage clear — no blockages', 'Plumber sign-off'],
    });

    // ═══════════════════════════════════════════════════════════════
    //  MENU & PRICING (10 tasks)
    // ═══════════════════════════════════════════════════════════════

    await T('Menu & Pricing', 'Research Hornchurch competitors — menus and prices', {
      desc: 'Every competing restaurant, takeaway, fast food in Hornchurch. Document menus, prices, portions, USP.',
      priority: 'high', labels: ['Research'],
      checklist: ['List all competitors within 1-mile radius', 'Collect menus (photos, Deliveroo/UberEats)', 'Note price ranges', 'What they do well / where they lack', 'Gaps in market', 'Create comparison spreadsheet'],
    });

    await T('Menu & Pricing', 'Research most popular running items in the area', {
      desc: 'What do Hornchurch people actually order most? Check delivery apps and reviews.',
      priority: 'high', labels: ['Research'],
      checklist: ['Check Deliveroo/UberEats/JustEat trending', 'Google reviews — what do people praise?', 'Survey friends/family', 'Top 10 most ordered dish types', 'Which cuisines underserved'],
    });

    await T('Menu & Pricing', 'Research Hornchurch demographics and footfall patterns', {
      desc: 'Who lives, works, and passes through Hornchurch. School times, bus routes, commuter patterns — determines when people eat.',
      priority: 'high', labels: ['Research', 'Demographics'],
      checklist: ['Population demographics: age, income, family sizes', 'School locations and dismissal times', 'Bus routes near restaurant and schedules', 'Train station proximity and peak commuter times', 'Lunchtime office worker patterns', 'Weekend vs weekday footfall', 'Evening economy — pub/entertainment crowd', 'Determine optimal restaurant operating hours'],
    });

    await T('Menu & Pricing', 'Design 4-tier menu pricing structure', {
      desc: 'Tier 1: Premium/rare. Tier 2: Mid-range both classes. Tier 3: Budget for students. Tier 4: Deals, bundles, midnight specials.',
      priority: 'high', labels: ['Pricing', 'Core'],
    }, [
      { title: 'Tier 1 — Premium & Signature items', priority: 'high', checklist: ['5-8 signature dishes', 'Premium pricing (70%+ margin)', '"Only at SpaceChips" dishes', 'Photo-worthy presentation'] },
      { title: 'Tier 2 — Mid-range crowd pleasers', priority: 'high', checklist: ['10-15 core items', 'Competitive with area average', 'Appeals to professionals and families', '60-65% margin target'] },
      { title: 'Tier 3 — Student & budget-friendly', priority: 'high', checklist: ['8-10 affordable items', 'Under £5-6', 'Target school students and daily workers', 'Smaller portions, lower cost ingredients', '55%+ margin'] },
      { title: 'Tier 4 — Meal deals, bundles & midnight specials', priority: 'high', checklist: ['Family/couple/mates group deals', 'Main + side + drink combos', 'Midnight special menu (after 10pm)', 'Lunchtime express (12-2pm)', 'Student meal deal with ID', 'Break-even calculation per deal'] },
    ]);

    await T('Menu & Pricing', 'Plan kids menu', {
      desc: 'Dedicated kids section — smaller portions, fun names, healthy options, affordable.',
      priority: 'medium', labels: ['Menu'],
      checklist: ['5-6 kids items', 'Fun names and presentation', '1-2 healthier options', 'Price under £4', 'Optional: activity placemat / colouring sheet'],
    });

    await T('Menu & Pricing', 'Plan seasonal menus — winter and summer', {
      desc: 'Comfort food and hot drinks for winter. Light salads, cold drinks, ice cream for summer.',
      priority: 'low', status: 'backlog', labels: ['Seasonal'],
      checklist: ['Winter: soups, loaded fries, hot chocolate, chai', 'Summer: salads, grilled items, frozen desserts', 'Full swap or seasonal specials only?', 'Consistent tier pricing'],
    });

    await T('Menu & Pricing', 'Design juices, shakes & desserts section', {
      desc: 'Full drinks and desserts — high-margin category.',
      priority: 'medium', labels: ['Menu', 'Beverages'],
      checklist: ['Fresh juice options', 'Milkshake menu (Oreo, Nutella, Biscoff)', 'Smoothies', 'Desserts: brownies, cheesecake, waffles, sundaes', 'Hot drinks: chai, coffee, hot chocolate', 'Price with margin calculation', 'Social-media-worthy presentation'],
    });

    await T('Menu & Pricing', 'Plan calorie-efficient and healthier options', {
      desc: 'Calorie-conscious items — grilled, salads, protein bowls, low-sugar drinks. To be discussed.',
      priority: 'low', status: 'backlog', labels: ['Health', 'Menu'],
      checklist: ['Research calorie counts', '4-6 "lite" versions', 'Grilled instead of fried', 'Salad/protein bowl section', 'Fresh juice as healthy option', 'Calorie labels on menu or separate section?'],
    });

    await T('Menu & Pricing', 'Discount and voucher mathematics', {
      desc: 'Exact maths behind every discount, voucher, deal. No deal loses money. Assigned to Hashmat.',
      priority: 'medium', assignees: [h], labels: ['Finance', 'Pricing'],
      checklist: ['Food cost for every menu item', 'Minimum margin per item (never below 50%)', 'Model each deal at discount price — still profitable?', 'Loyalty reward cost modelling', 'Opening week promo: what can we afford free?', 'Student discount: % off or fixed price?', 'Master spreadsheet with all calculations'],
    });

    // ═══════════════════════════════════════════════════════════════
    //  LOCAL MARKETING (4 tasks)
    // ═══════════════════════════════════════════════════════════════

    await T('Local Marketing', 'Design and distribute flyers', {
      priority: 'medium', labels: ['Print'],
      checklist: ['Design flyer A5 double-sided', 'Logo, tagline, opening date, location, QR code', 'Opening offer on flyer', '2,000-5,000 copies printed', 'Distribution zones: high street, schools, stations', 'Assign distribution', 'Track progress'],
    });

    await T('Local Marketing', 'Create hype through TikTech shops', {
      desc: 'Use TikTech retail locations as marketing channel — flyers at tills, cross-promo posters, loyalty tie-in.',
      priority: 'medium', labels: ['TikTech', 'Cross-promo'],
      checklist: ['Design counter display for TikTech shops', 'Print flyers/cards for TikTech tills', 'Brief TikTech staff to mention SpaceChips', 'Cross-promo voucher: TikTech receipt = 10% off?', 'SpaceChips receipt = TikTech discount?'],
    });

    await T('Local Marketing', 'Street signage and banners', {
      priority: 'high', labels: ['Signage'],
      checklist: ['Design main fascia sign', 'Get quotes for manufacturing and install', 'A-board / pavement sign', 'Window vinyl: menu highlights, hours, socials', 'Check Havering council signage regulations', 'Directional signs if off main road'],
    });

    await T('Local Marketing', 'Additional local marketing ideas', {
      priority: 'low', status: 'backlog', labels: ['Ideas'],
      checklist: ['Partner with schools for event catering', 'Sponsor local kids football team', 'Business card drops at offices and gyms', 'Car magnet for delivery vehicles', 'Community noticeboard posters', 'Local newspaper ad/editorial', 'Hornchurch Facebook groups — announce opening'],
    });

    // ═══════════════════════════════════════════════════════════════
    //  BRANDING & IDENTITY (2 tasks)
    // ═══════════════════════════════════════════════════════════════

    await T('Branding & Identity', 'Research colour themes and brand meaning', {
      desc: 'Psychology behind restaurant colours. What SpaceChips should feel like.',
      priority: 'high', labels: ['Research', 'Brand'],
      checklist: ['Colour psychology for restaurants', 'Study 10 successful restaurant brands', 'Define SpaceChips personality: fun, bold, affordable, community', 'Tagline brainstorm — 10+ options', 'Name analysis: SpaceChips — cosmic, fun, memorable', 'Present to team'],
    });

    await T('Branding & Identity', 'Design complete brand plan — Gantt chart', {
      desc: 'Full project plan for completing brand identity with every step and deadline.',
      priority: 'high', labels: ['Planning'],
      checklist: ['Week 1: Research and mood boards', 'Week 2: Logo concepts — 3 directions', 'Week 2: Team review and feedback', 'Week 3: Final logo + refinement', 'Week 3: Colour palette, typography, brand guide', 'Week 3: Tagline finalisation', 'Week 4: Apply to menu, signage, packaging, socials', 'Week 4: Trademark registration', 'Create Gantt chart in spreadsheet'],
    });

    // ═══════════════════════════════════════════════════════════════
    //  CERTIFICATIONS & COMPLIANCE (2 tasks)
    // ═══════════════════════════════════════════════════════════════

    await T('Certifications & Compliance', 'Level 3 Food Hygiene Certificate', {
      desc: 'Mandatory Level 3 Food Hygiene — required for food business supervisor.',
      priority: 'urgent', assignees: [h], labels: ['Mandatory', 'Certification'],
      checklist: ['Find accredited Level 3 course', 'Book course date', 'Complete coursework and exam', 'Receive certificate', 'Display in restaurant (legal requirement)', 'Register food business with Havering Council'],
    });

    await T('Certifications & Compliance', 'Register food business with Havering Council', {
      desc: 'Must register at least 28 days before opening. Free to do.',
      priority: 'urgent', assignees: [h], labels: ['Mandatory', 'Legal'],
      checklist: ['Complete registration on Havering Council website', 'Submit 28+ days before opening', 'Prepare for Environmental Health Officer visit', 'HACCP food safety plan ready before inspection'],
    });

    // ═══════════════════════════════════════════════════════════════
    //  PROCUREMENT & SUPPLY CHAIN (1 task)
    // ═══════════════════════════════════════════════════════════════

    await T('Procurement & Supply Chain', 'Research materials, ingredients, and supplier sources', {
      desc: 'Reliable suppliers for ingredients, packaging, cleaning, disposables.',
      priority: 'high', assignees: [a], labels: ['Research', 'Suppliers'],
      checklist: ['Meat suppliers — halal, quality, bulk pricing', 'Vegetables/fresh produce — local vs wholesale', 'Bread, buns, wraps', 'Sauces, spices, oils — bulk', 'Packaging: boxes, bags, cups, cutlery', 'Cleaning supplies', 'Napkins, tissues, kitchen roll', '3 quotes per category', 'Negotiate credit terms / payment schedules'],
    });

    // ═══════════════════════════════════════════════════════════════
    //  LOGISTICS & EQUIPMENT (2 tasks)
    // ═══════════════════════════════════════════════════════════════

    await T('Logistics & Equipment', 'Research all devices and equipment needed', {
      priority: 'high', labels: ['Equipment'],
      checklist: ['EPOS till / tablet', 'Card payment terminals', 'Kitchen display screen (KDS)', 'Receipt and order ticket printer', 'Tablet for delivery app orders', 'CCTV system', 'Wi-Fi router (customer + staff)', 'Sound system / speakers', 'Digital menu board'],
    });

    await T('Logistics & Equipment', 'Connect with delivery apps', {
      desc: 'Get SpaceChips on Deliveroo, UberEats, JustEat.',
      priority: 'high', labels: ['Delivery', 'Integrations'],
      checklist: ['Apply to Deliveroo', 'Apply to UberEats', 'Apply to JustEat', 'Negotiate commission rates', 'Upload menu and photos', 'Get delivery tablets set up', 'Test order flow end-to-end', 'Own delivery too?'],
    });

    // ═══════════════════════════════════════════════════════════════
    //  RECRUITMENT & STAFFING (4 tasks)
    // ═══════════════════════════════════════════════════════════════

    await T('Recruitment & Staffing', 'Advertise roles on job platforms', {
      priority: 'high', labels: ['Hiring'],
      checklist: ['Write Head Chef job description', 'Write Kitchen Helper description (2-3 roles)', 'Post on Indeed', 'Post on LinkedIn', 'Post on TotalJobs', 'Post on Facebook page', 'Share in Hornchurch community groups', 'Set application deadline'],
    });

    await T('Recruitment & Staffing', 'Set recruitment timeline', {
      priority: 'high', labels: ['Planning'],
      checklist: ['Week 1: Post all job ads', 'Week 2-3: Review and shortlist', 'Week 3-4: Interviews', 'Week 4: Send offers', 'Week 5: Staff start — training', 'Week 6: Fully trained before opening'],
    });

    await T('Recruitment & Staffing', 'Hire professional head chef', {
      desc: 'Experienced head chef — leads kitchen, maintains consistency, handles pressure.',
      priority: 'urgent', labels: ['Key Hire'],
      checklist: ['Define requirements (3+ years experience)', 'Salary range research for area', 'Shortlist 5-10 candidates', 'Trial shift for top 2-3', 'Check references', 'Make offer and confirm start date'],
    });

    await T('Recruitment & Staffing', 'Hire 2-3 kitchen helpers', {
      desc: 'Supporting staff — prep, cleaning, assisting head chef, packaging.',
      priority: 'high', labels: ['Hiring'],
      checklist: ['Define role requirements', 'Part-time or full-time?', 'Interview top candidates', 'Level 2 food hygiene required', 'Start dates aligned with training'],
    });

    // ═══════════════════════════════════════════════════════════════
    //  SOFTWARE & SERVICES (2 tasks)
    // ═══════════════════════════════════════════════════════════════

    await T('Software & Services', 'Complete EPOS system for restaurant', {
      desc: 'Full POS — orders, payments, receipts, kitchen display, sales reporting.',
      priority: 'high', assignees: [h], labels: ['EPOS', 'Core'],
      checklist: ['Build custom (POS v2) or buy (iZettle/Square/Clover)?', 'Menu management, order flow, payments', 'Card machine integration', 'Kitchen display screen', 'Receipt printer', 'Daily sales reporting', 'Cash drawer', 'Staff login tracking'],
    });

    await T('Software & Services', 'Connect EPOS to delivery apps and online ordering', {
      desc: 'Integrate EPOS with Deliveroo/UberEats/JustEat — all orders in one system.',
      priority: 'high', status: 'backlog', assignees: [h], labels: ['EPOS', 'Integration'],
      checklist: ['Research aggregators: Deliverect, Ordermark, HubRise', 'Or direct API integration if custom EPOS', 'All delivery orders to same kitchen printer', 'Unified order screen', 'Test with mock orders before go-live'],
    });

    // ═══════════════════════════════════════════════════════════════
    //  LEGAL & ETHICS (1 task)
    // ═══════════════════════════════════════════════════════════════

    await T('Legal & Ethics', 'Create complete code of conduct for restaurant', {
      desc: 'Staff behaviour, food handling, customer service, hygiene, disciplinary process.',
      priority: 'medium', assignees: [t], labels: ['Policy', 'Document'],
      checklist: ['Company values intro', 'Dress code and personal hygiene', 'Food handling and preparation rules', 'Customer interaction standards', 'Phone/social media policy during work', 'Health and safety responsibilities', 'Absence and lateness policy', 'Disciplinary procedure', 'Grievance process', 'Equal opportunity and anti-discrimination', 'Confidentiality (recipes, pricing, data)', 'Staff sign-off page'],
    });

    // ═══════════════════════════════════════════════════════════════
    //  FINANCE & BUDGETING (1 task)
    // ═══════════════════════════════════════════════════════════════

    await T('Finance & Budgeting', 'Create master budget and cost tracker', {
      desc: 'Central spreadsheet: all costs, revenue projections, break-even, cash flow.',
      priority: 'high', assignees: [h], labels: ['Finance', 'Core'],
      checklist: ['List all cost categories', 'One-time: fit-out, equipment, signage, branding', 'Recurring: rent, utilities, salaries, stock, insurance', 'Marketing budget allocation', 'Contingency (10-15%)', 'Revenue projections: pessimistic, realistic, optimistic', 'Break-even analysis', 'Monthly cash flow forecast — first 6 months'],
    });

    // ─── Done ───
    const taskCount = await Task.countDocuments({ project: pid });
    console.log(`[AutoSeed] ✓ SpaceChips Restaurant seeded: 12 departments, ${taskCount} tasks`);

    await mongoose.disconnect();
  } catch (err) {
    console.error('[AutoSeed] Error:', err);
  }
}
