# Spacechips — Project & Team Management

A full-stack Next.js application for managing projects, tasks, departments, and team communication. Built with Next.js 14 App Router, MongoDB/Mongoose, and Tailwind CSS.

## Features

### Project Management (Hierarchy)
- **Projects** → Top-level containers (e.g., "SpaceChips Restaurant")
- **Departments** → Organized divisions within a project (e.g., Menu Planning, Marketing, Procurement, Construction)
- **Tasks** → Individual work items with Kanban board view
- **Subtasks** → Nested tasks under parent tasks
- **Checklists** — Granular todo items within each task

### Task Management (Trello/Asana-like)
- Kanban board with 5 columns: Backlog → To Do → In Progress → Review → Done
- Priority levels: Low, Medium, High, Urgent
- Assignees — assign team members to tasks
- Due dates and start dates
- Labels for categorization
- Comments on tasks
- Checklist with progress tracking
- Subtasks with status tracking
- Quick status change directly from the board

### Chat Rooms (Messenger-like)
- Create private or public rooms
- Invite-only access (only members can see room content)
- Real-time messaging with polling (3-second interval)
- Message grouping by date
- Room types: Private, General, Project, Department
- File sharing support (architecture ready for local → cloud migration)

### Meetings & Scheduling
- Schedule one-time or recurring meetings (daily, weekly, biweekly, monthly)
- Invite attendees with automatic notification alerts
- RSVP tracking: Accepted, Declined, Tentative, Pending
- Send custom alerts/reminders to all attendees at any time
- Meeting agenda and collaborative notes
- Cancel meetings with auto-notification to all attendees
- Virtual meeting link support (Zoom, Teams, etc.)
- Recurring meeting series with individual instance management

### Notifications
- In-app notification system with real-time polling
- Notification bell with unread count badge
- Types: Meeting invites, updates, cancellations, reminders, RSVP responses
- Mark individual or all notifications as read
- Click-through to relevant meeting/page

### Authentication
- 4 seeded users (no signup required)
- JWT-based auth with HTTP-only cookies
- Role-based: Admin and User roles
- Protected routes via middleware

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Database:** MongoDB with Mongoose ODM
- **Auth:** JWT + bcryptjs
- **Styling:** Tailwind CSS with custom design system
- **Language:** TypeScript
- **Deployment:** Vercel-ready

## Getting Started

### 1. Clone & Install
```bash
git clone <your-repo-url>
cd spacechips
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env.local` and fill in your values:
```bash
cp .env.example .env.local
```

Required variables:
- `MONGODB_URI` — Your MongoDB connection string (Atlas or local)
- `JWT_SECRET` — A random secret string for JWT signing

### 3. Run Development Server
```bash
npm run dev
```

On first startup, the app **automatically seeds** the database:
- 4 users (Hashmat as admin, Fazan/Tahir/Ammir as members)
- SpaceChips Restaurant project with 12 departments and 45+ tasks

If data already exists, seeding is skipped entirely.

### 4. Login
Navigate to `http://localhost:3000/login`

| Name | Email | Password | Role |
|------|-------|----------|------|
| Hashmat Ali | hashmat@spacechips.com | admin123 | Admin |
| Fazan Siddiq | fazan@spacechips.com | user123 | User |
| Tahir Ejaz | tahir@spacechips.com | user123 | User |
| Ammir Ejaz | ammir@spacechips.com | user123 | User |

## Deploy to Vercel

1. Push to GitHub
2. Import in Vercel
3. Add environment variables in Vercel dashboard:
   - `MONGODB_URI`
   - `JWT_SECRET`
4. Deploy!

## API Routes

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/seed` | Seed database with users |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/users` | List all users |
| GET/POST | `/api/projects` | List/Create projects |
| GET/PUT/DELETE | `/api/projects/[id]` | Single project CRUD |
| GET/POST | `/api/departments` | List/Create departments |
| GET/PUT/DELETE | `/api/departments/[id]` | Single department CRUD |
| GET/POST | `/api/tasks` | List/Create tasks |
| GET/PUT/DELETE | `/api/tasks/[id]` | Single task CRUD |
| POST | `/api/tasks/[id]/comments` | Add comment to task |
| POST/PUT/DELETE | `/api/tasks/[id]/checklist` | Manage task checklist |
| GET/POST | `/api/rooms` | List/Create rooms |
| GET/PUT | `/api/rooms/[id]` | Single room |
| GET/POST | `/api/rooms/[id]/messages` | Room messages |
| GET/POST | `/api/meetings` | List/Create meetings |
| GET/PUT/DELETE | `/api/meetings/[id]` | Single meeting + RSVP + alerts |
| GET/PUT | `/api/notifications` | List/Mark read notifications |

## Project Structure

```
src/
├── app/
│   ├── (auth)/login/          # Login page
│   ├── (dashboard)/           # Protected dashboard layout
│   │   ├── projects/          # Projects list & detail
│   │   ├── meetings/          # Meetings list & detail
│   │   ├── rooms/             # Rooms list & chat
│   │   └── settings/          # Settings page
│   ├── api/                   # API routes
│   │   ├── auth/              # Auth endpoints
│   │   ├── projects/          # Project CRUD
│   │   ├── departments/       # Department CRUD
│   │   ├── tasks/             # Task CRUD + comments + checklist
│   │   ├── rooms/             # Room CRUD + messages
│   │   ├── meetings/          # Meeting CRUD + RSVP + alerts
│   │   ├── notifications/     # Notification list + mark read
│   │   ├── users/             # Users list
│   │   └── seed/              # Database seeding
│   ├── globals.css            # Global styles
│   └── layout.tsx             # Root layout
├── components/
│   ├── layout/Sidebar.tsx     # Navigation sidebar + notification bell
│   ├── tasks/TaskBoard.tsx    # Dynamic Kanban board
│   ├── tasks/TaskDetail.tsx   # Task detail slide-over
│   ├── ui/Modal.tsx           # Reusable modal
│   └── ui/NotificationBell.tsx # Notification dropdown
├── context/AuthContext.tsx     # Auth state management
├── hooks/useApi.ts            # Data fetching hooks
├── lib/
│   ├── db.ts                  # MongoDB connection
│   ├── auth.ts                # JWT utilities
│   ├── api-response.ts        # Response helpers
│   └── notifications.ts       # Send notification utility
├── models/                    # Mongoose schemas
│   ├── User.ts
│   ├── Project.ts
│   ├── Department.ts          # Includes dynamic columns
│   ├── Task.ts
│   ├── Comment.ts
│   ├── Room.ts
│   ├── Message.ts
│   ├── Meeting.ts             # Recurrence + RSVP
│   └── Notification.ts
└── middleware.ts               # Route protection
```

## Extending the App

The architecture is designed for easy extension:

- **Add permissions**: Modify API route handlers to check `auth.role`
- **Add file uploads**: The attachment schema is ready; add a file upload API with `formidable`
- **Add real-time**: Replace polling with WebSockets or Server-Sent Events
- **Add notifications**: Create a Notification model and emit events
- **Add cloud storage**: Swap local file paths with S3/GCS URLs
- **Add drag-and-drop**: Add `@hello-pangea/dnd` to the Kanban board

## License

Private — All rights reserved.
