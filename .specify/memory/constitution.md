<!-- Sync Impact Report
Version change: 1.0.0 → 1.1.0
List of modified principles: Minimal Dependencies (updated description to accommodate Next.js and MySQL)
Added sections: none
Removed sections: none
Templates requiring updates: none (templates not present)
Follow-up TODOs: none
-->

# DICT Attendance Monitoring System Constitution

## Core Principles

### Minimal Dependencies
The system must minimize external dependencies beyond the core stack (Next.js and MySQL). Prefer built-in features and lightweight libraries.

### Responsive Design
The website must be optimized for both mobile and desktop devices. Use responsive design techniques to ensure usability across screen sizes.

### Accessibility Standards
All components must adhere to WCAG 2.1 AA accessibility standards. Include proper ARIA labels, keyboard navigation, and screen reader support.

### Location Proximity Monitoring
Attendance is recorded based on proximity to admin-defined checkpoints. Use geolocation APIs to verify location accuracy.

### Admin Checkpoint Management
Administrators can define and manage checkpoints. The system must provide secure interfaces for admin functions.

### Technology Stack
The system uses Next.js as the React framework for server-side rendering and routing, and MySQL as the relational database for data persistence. All components must integrate seamlessly with these technologies.

## Security Requirements

As a government system, ensure data privacy, secure authentication, and compliance with relevant regulations. Use HTTPS, encrypt sensitive data, and implement proper access controls.

## Development Workflow

Follow agile development practices. Require code reviews, automated testing, and continuous integration. Use semantic versioning for releases.

## Governance

Amendments to this constitution require consensus from the development team and documentation of changes. All code must comply with these principles.

**Version**: 1.1.0 | **Ratified**: 2025-09-21 | **Last Amended**: 2025-09-21