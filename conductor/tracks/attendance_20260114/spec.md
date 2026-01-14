# Specification: Complete the Attendance Recording and Reporting Flow

## Context
The Attendance System is a high-priority feature for EduCore, aiming to streamline the manual workload of tracking student attendance. While the basic structure exists, the complete flow from recording daily registers to generating insightful reports needs to be finalized. This track focuses on implementing the robust backend logic for attendance marking and creating the necessary frontend dashboard views for administrators.

## Goals
1.  **Backend:** Implement secure and validated API endpoints for creating, updating, and retrieving daily attendance registers.
2.  **Backend:** Implement aggregation logic to calculate attendance trends (daily, weekly, monthly) per class and per student.
3.  **Frontend:** Create a user-friendly "Daily Register" view for teachers/admins to mark attendance quickly.
4.  **Frontend:** Create an "Attendance Dashboard" widget/page to display attendance trends and alerts.
5.  **Quality:** Ensure all new code adheres to the 80% test coverage requirement and follows the project's style guides.

## Scope
-   **In Scope:**
    -   API for `POST /attendance/register` (Bulk create/update).
    -   API for `GET /attendance/reports/trends`.
    -   Frontend component for the Attendance Register grid.
    -   Frontend component for Attendance Charts/Graphs.
    -   Integration with existing `Student` and `Class` entities.
-   **Out of Scope:**
    -   SMS/Email notifications (part of the Messaging module, though hooks can be left).
    -   Mobile app implementation (focus is on Admin Web Dashboard).

## Detailed Requirements

### 1. Backend: Attendance Management
-   **Entity:** Ensure `AttendanceRecord` entity captures: student ID, date, status (Present, Absent, Late, Excused), and optional remarks.
-   **Validation:** Prevent duplicate records for the same student on the same day. Ensure valid status codes.
-   **Service:** `AttendanceService` must handle bulk updates efficiently (transactional).

### 2. Backend: Reporting Service
-   **Aggregation:** specific endpoints to fetch:
    -   % Attendance per class for a date range.
    -   List of students with > X consecutive absences.
-   **Performance:** Optimize queries for reporting to handle large datasets.

### 3. Frontend: Daily Register Interface
-   **UX:** specific focus on *speed*. Default to "Present" for all, allowing quick toggles for absentees.
-   **Feedback:** Visual confirmation of successful save.
-   **Data:** Fetch class lists dynamically.

### 4. Frontend: Dashboard & Visuals
-   **Components:** Use charting libraries (e.g., Recharts or Chart.js if installed, or simple CSS bars) to show trends.
-   **Widgets:** "Today's Absenteeism" summary card on the main dashboard.

## Technical Considerations
-   **Database:** Use PostgreSQL transactions for bulk attendance marking to ensure data integrity.
-   **State Management:** Use Zustand to manage the temporary state of the register before saving.
-   **API:** Follow RESTful conventions.

## References
-   `product.md`: Goals for "Attendance System".
-   `product-guidelines.md`: "Efficiency & Utility" UX philosophy.
