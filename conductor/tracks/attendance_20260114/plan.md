# Plan: Complete the Attendance Recording and Reporting Flow

## Phase 1: Backend Implementation [checkpoint: d046e18]
- [x] Task: Create or Update Attendance Entities and DTOs c58b215
- [x] Task: Implement Attendance Service Logic ccd51bc
- [x] Task: Implement Attendance Controller 9d165a7
- [x] Task: Conductor - User Manual Verification 'Phase 1: Backend Implementation' (Protocol in workflow.md) d046e18

## Phase 2: Reporting Engine (Backend) [checkpoint: d228a32]
- [x] Task: Implement Aggregation Queries c8918d4
- [x] Task: Expose Reporting Endpoints e33cda5
- [x] Task: Conductor - User Manual Verification 'Phase 2: Reporting Engine (Backend)' (Protocol in workflow.md) d228a32

## Phase 3: Frontend - Daily Register
- [x] Task: Create Attendance API Client 62320a5
    -   Implement `attendance.ts` in `src/api` using the Axios instance.
    -   Add React Query hooks for fetching and mutating attendance data.
- [x] Task: Build Register UI Component e77b4e8
    -   Create `RegisterGrid` component with "Mark All Present" functionality.
    -   Implement quick toggle interactions for status changes.
- [x] Task: Integrate Register Page 83eb7de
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
