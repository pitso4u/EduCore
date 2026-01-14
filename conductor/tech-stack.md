# Technology Stack: EduCore

## Core Technologies
- **Programming Language:** TypeScript (Shared across frontend and backend for type safety and code reuse).
- **Runtime Environment:** Node.js (>=18.0.0).

## Backend (API Core)
- **Framework:** NestJS (Node.js) - A progressive Node.js framework for building efficient, reliable, and scalable server-side applications.
- **ORM:** TypeORM - An ORM that can run in NodeJS and can be used with TypeScript.
- **Database:** PostgreSQL (>=14) - Primary relational database for persistent storage.
- **Caching & Queuing:** Redis (>=6) - Used for high-performance caching and event-driven message queuing (Bull).
- **Architecture:** Event-driven (pub/sub) architecture for modularity and scalability.

## Frontend (Admin Web)
- **Framework:** React (Vite) - For building the central administrator dashboard.
- **State Management:** Zustand - A small, fast, and scalable bearbones state-management solution.
- **Data Fetching:** TanStack Query (React Query) - For declarative and efficient server-state management.
- **Routing:** React Router DOM - For handling navigation within the web application.

## Infrastructure & Tooling
- **Package Management:** npm (with Workspaces) - Managing the monorepo structure (backend, frontend, shared).
- **Process Management:** Concurrently - For running backend and frontend development servers simultaneously.
- **Documentation:** Swagger/OpenAPI - Automatically generated API documentation within NestJS.
