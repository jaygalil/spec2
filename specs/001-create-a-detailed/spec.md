/specify Create a comprehensive technical specification for the DICT Attendance Monitoring System, expanding it to include Employee Time Logging and automated CSC Form 48 Report Generation. This specification must be fully compliant with the project constitution. The system will be built using Next.js and MySQL. All user interfaces must be responsive and meet WCAG 2.1 AA accessibility standards. Security is paramount, requiring strong authentication for all roles (Admin and Employee) and encryption for sensitive data.

The specification must detail the following functional areas:
- **Admin Checkpoint Management:** Full CRUD functionality for attendance checkpoints.
- **Employee Management:** An admin interface for managing employee records (CRUD operations).
- **Employee Time Logging:** A secure portal for employees to log their daily time in and time out. The system must capture the timestamp and geolocation data to validate proximity to a checkpoint. To provide flexibility, allow employees to submit manual time log entries for correction or for work performed outside of a checkpoint; these entries must be flagged for admin review and approval.
- **Report Generation:** A feature to automatically generate an employee's Daily Time Record (DTR) in the format of CSC (Civil Service Commission) Form 48 for a given date range. The output should be a printable and accurately formatted document.

The specification must also define the necessary MySQL table schemas for `employees` and `time_logs`, and detail all RESTful API endpoints required for checkpoint management, employee management, time logging, and report generation, including their request/response structures.

