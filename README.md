# EduCore - School Operating System ✅ Feature-Complete (Phase 10 Complete) ✅ Feature-Complete (Phase 10 Complete)

A comprehensive, modular school management platform designed to assist principals in assessment and information gathering, enable seamless communication across all stakeholders, and provide domain-specific applications for school operations.

## Current Status

All phases of the frontend development plan are now complete, including Reports & Settings (Phase 10) and Finance integration. The EduCore frontend is feature-complete and ready for testing and deployment.

## Architecture Overview

EduCore is built as a **single platform with multiple modules**, not separate silos:

```
┌─────────────┐
│  Mobile App │  (Teachers, Parents, Learners)
└──────┬──────┘
       │
┌─────────────┐  ┌─────▼─────┐  ┌─────────────┐
│ Admin Web   │◀▶│  API Core │◀▶│ Message Bus │
│ (Principal) │  └─────┬─────┘  └─────────────┘
└─────────────┘        │
                 ┌─────▼─────────────────────┐
                 │     Domain Services        │
                 │ Attendance | Library |    │
                 │ Assets | Timetable |      │
                 │ Sports | Student Cards    │
                 └───────────────────────────┘
```

## Core Features

### 1. Identity & Roles (RBAC)
- Single source of truth for users
- Roles: Principal, Deputy/Admin, Teacher, Learner, Parent, Coach, Librarian
- Scoped permissions system

### 2. Messaging & Communication Engine
- Announcements (broadcast)
- Direct messages
- Classroom messages
- Emergency alerts
- Automated system notifications
- Forms / acknowledgements
- Multi-channel delivery (in-app, push, SMS, email)

### 3. Assessment & Data Collection
- Surveys (staff, learners, parents)
- Incident reports
- Academic snapshots
- Compliance checklists
- Observations
- Dashboards & analytics
- Export capabilities

## Domain Applications

1. **Attendance System** - Daily registers, auto-alerts, trends
2. **Library System** - Catalog, issue/return, overdue tracking
3. **Asset Management** - Registry, assignments, maintenance logs
4. **Timetable System** - Class/teacher timetables, room allocation
5. **Student Card System** - NFC/QR/Barcode identity tokens
6. **Sports Management** - Teams, schedules, fixtures, results
7. **Finance System** - Income/expense tracking, financial reports

## Tech Stack

### Backend
- **Framework**: NestJS (Node.js)
- **Database**: PostgreSQL
- **Cache/Queue**: Redis
- **Architecture**: Event-driven (pub/sub)

### Frontend
- **Web**: React (Admin/Principal dashboard)
- **Mobile**: React Native (Teachers, Parents, Learners)
- **Offline**: PWA support with local storage/SQLite

## Getting Started

### Prerequisites
- Node.js >= 18.0.0
- PostgreSQL >= 14
- Redis >= 6
- Docker (optional, for containerized setup)

### Installation

```bash
# Install dependencies
npm install

# Set up environment variables
cp frontend/.env.example frontend/.env
# Edit frontend/.env with your configuration

# Run database migrations
cd backend && npm run migration:run

# Start development servers
npm run dev
```

### Development

```bash
# Backend only
npm run dev:backend

# Frontend only
npm run dev:frontend

# Both (recommended)
npm run dev
```

## Project Structure

```
EduCore/
├── backend/          # NestJS API
│   ├── src/
│   │   ├── core/     # Identity, Messaging, Assessment
│   │   └── modules/  # Domain apps
│   └── ...
├── frontend/         # React web app
│   └── ...
├── shared/           # Shared types and utilities
│   └── ...
└── ...
```

## License

Private - All rights reserved
