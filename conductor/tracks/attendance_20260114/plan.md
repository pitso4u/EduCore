# Plan: Complete the Attendance Recording and Reporting Flow

## Phase 1: Backend Implementation [checkpoint: d046e18]
- [x] Task: Create or Update Attendance Entities and DTOs c58b215
- [x] Task: Implement Attendance Service Logic ccd51bc
- [x] Task: Implement Attendance Controller 9d165a7
- [x] Task: Conductor - User Manual Verification 'Phase 1: Backend Implementation' (Protocol in workflow.md) d046e18

## Phase 2: Reporting Engine (Backend)
- [x] Task: Implement Aggregation Queries c8918d4
    -   Write tests for aggregation logic.
    -   Implement methods in `AttendanceService` to calculate attendance percentages and identify consecutive absences.
- [x] Task: Expose Reporting Endpoints e33cda5
    -   Implement `GET /attendance/stats/daily` and `GET /attendance/stats/trends`.
- [ ] Task: Conductor - User Manual Verification 'Phase 2: Reporting Engine (Backend)' (Protocol in workflow.md)

## Phase 3: Frontend - Daily Register
- [ ] Task: Create Attendance API Client
    -   Implement `attendance.ts` in `src/api` using the Axios instance.
    -   Add React Query hooks for fetching and mutating attendance data.
- [ ] Task: Build Register UI Component
    -   Create `RegisterGrid` component with "Mark All Present" functionality.
    -   Implement quick toggle interactions for status changes.
- [ ] Task: Integrate Register Page
    -   Create `AttendanceRegister` page route.
    -   Connect UI to API hooks and handle loading/error states.
- [ ] Task: Conductor - User Manual Verification 'Phase 3: Frontend - Daily Register' (Protocol in workflow.md)

## Phase 4: Frontend - Dashboard & Reports
- [ ] Task: Build Attendance Widgets
    -   Create `AttendanceSummaryCard` for the main dashboard.
    -   Implement a basic chart component for weekly trends.
- [ ] Task: Final Integration and Polish
    -   Ensure all views are responsive and adhere to the visual guidelines.
    -   Run full application integration tests (manual or automated).
- [ ] Task: Conductor - User Manual Verification 'Phase 4: Frontend - Dashboard & Reports' (Protocol in workflow.md)
