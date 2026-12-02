# Nirikshan Setu

### Your Voice. A Better City.

**Voice-First Civic Infrastructure & Public Service Platform**

Developed for the **Scaler × Flow — Build for Bharat Hackathon**

**Theme:** Public Infrastructure and Civic Services

---

## About the Project

Nirikshan Setu is a voice-first civic service platform designed to bridge the gap between citizens, infrastructure professionals and municipal authorities.

The platform aims to simplify civic complaint reporting, infrastructure inspections, task allocation, fieldwork management and resolution tracking through a unified digital experience.

The name **Setu** means bridge, representing our vision of connecting citizens and service authorities through accessible technology.

## Problem Statement

Citizens regularly encounter infrastructure problems such as damaged roads, blocked drainage, water leakage, non-functional streetlights and garbage accumulation.

Traditional complaint reporting systems often involve lengthy forms, complex interfaces and language barriers. These challenges can discourage citizens from reporting problems, particularly those with limited digital literacy.

Municipal authorities and infrastructure management teams also face difficulties in organizing complaints, coordinating field workers and monitoring resolution progress.

Nirikshan Setu addresses these challenges through a voice-first, role-based approach to civic service management.

## Our Solution

Nirikshan Setu brings citizens and infrastructure management teams together through a connected service workflow.

**Speak → Review → Submit → Assign → Resolve → Verify**

The platform prioritizes voice-assisted interaction while providing manual alternatives, making civic services easier to access and navigate.

Its role-based architecture provides dedicated workspaces for different stakeholders involved in reporting, inspecting, managing and resolving infrastructure issues.

## Key Features

- Voice-first user interface
- Civic complaint reporting and tracking
- Five dedicated role-based dashboards
- Infrastructure inspection management
- Department coordination and task allocation
- Fieldwork progress management
- Evidence and report management interfaces
- Resolution tracking
- Responsive layouts
- Identity and access management using Keycloak

## User Roles and Dashboards

### 1. Citizen

Designed to help citizens report civic problems and follow their resolution.

- Report infrastructure problems
- Voice-assisted complaint reporting
- View and track complaints
- Manage saved drafts
- Access municipal directory
- Reports and downloads

### 2. Inspection Inspector

A dedicated workspace for infrastructure inspections and site observations.

- Start infrastructure inspections
- View assigned inspections
- Record observations and site evidence
- Manage inspection drafts
- Review submitted reports
- Access inspection history and asset information

### 3. Supervisor

A centralized workspace for coordinating infrastructure inspections and maintenance activities.

- Review inspection reports
- Assign work to field teams
- Manage teams
- Monitor work progress
- Verify completed work
- Access reports and analytics

### 4. Field Worker

A field-friendly workspace designed around assigned maintenance and repair tasks.

- View today's tasks
- Access assigned work
- Review task instructions
- Update work progress
- Upload supporting evidence
- View work history

### 5. Municipal Corporation Officer

An administrative workspace for coordinating civic complaints and municipal services.

- Review citizen complaints
- Manage departments
- Access inspection reports
- Allocate tasks
- Track complaint resolution
- Access reports and analytics
- Manage municipal directory information

## Application Workflow

1. A citizen reports an infrastructure issue using the available voice or manual interface.
2. The complaint details are reviewed and submitted.
3. The responsible authority reviews the complaint.
4. Inspection or maintenance work is assigned as required.
5. The assigned team performs the work and records progress.
6. Completion information and supporting evidence are reviewed.
7. The complaint progresses towards verified resolution.

## Technology Stack

| Technology | Purpose |
|---|---|
| JavaScript | Application logic and interactive functionality |
| React.js | Component-based frontend development |
| CSS | Custom styling, responsive layouts and animations |
| Node.js | Backend runtime environment |
| Express.js | Backend services and API development |
| SQLite | Application data storage |
| Keycloak | Identity and access management |
| Docker | Application containerization and deployment |
| Git | Version control |
| GitHub | Source code management and team collaboration |

## System Architecture

The application follows a frontend and backend architecture with dedicated identity management and database services.

- **Frontend:** React.js, JavaScript and custom CSS.
- **Backend:** Node.js and Express.js.
- **Database:** SQLite.
- **Identity Management:** Keycloak.
- **Containerization:** Docker.

The architecture separates the user interface, application services, identity management and data storage to support maintainability and future development.

## Voice-First Design

Voice interaction is central to the Nirikshan Setu experience.

Our design approach focuses on:

- Reducing dependence on typing and lengthy forms.
- Supporting natural-language interaction.
- Providing clear and understandable interfaces.
- Allowing users to review information before submission.
- Providing manual alternatives alongside voice controls.
- Maintaining a consistent experience across role-based dashboards.

This approach aims to make digital civic services more accessible to people with different levels of digital literacy.

## User Interface and Accessibility

Nirikshan Setu follows a consistent visual identity across its public pages and role-based dashboards.

The interface includes:

- Navy, teal and golden colour palette.
- Animated microphone interface.
- Dedicated role-based navigation.
- Clear visual hierarchy.
- Responsive cards, forms and layouts.
- Voice-first interaction with manual alternatives.
- Clear status indicators and user feedback.

The design prioritizes usability, consistency and accessibility.

## Getting Started

### Prerequisites

- Git
- Docker
- A modern web browser
- Microphone access for supported voice features

### Running the Application

1. Clone this GitHub repository.
2. Navigate to the project directory.
3. Start the application using the Docker configuration provided in the repository.
4. Open the application using the configured local address.
5. Allow microphone access when using supported voice features.

Docker provides a consistent environment for running the application and its configured services.

SMS Gateway credentials and authentication settings are configured in `backend/sms-gateway-config.cjs`. The application does not require or load a `.env` file.

## Reliability and Service Continuity

Nirikshan Setu's reliability strategy focuses on maintaining alternative interaction methods and reducing dependence on individual external services.

The approach includes:

- Manual interaction when voice functionality is unavailable.
- User review before important submissions.
- Structured application data management.
- Dedicated identity and access management.
- Containerized application deployment.
- Future flexibility to adapt voice and AI integrations as service requirements evolve.

## Target Users

Nirikshan Setu is designed for:

- Citizens and local communities
- Elderly citizens
- People with limited digital literacy
- Infrastructure inspection professionals
- Supervisors and maintenance teams
- Municipal departments and local authorities
- Public and private infrastructure management organizations

## Launch Plan

Our proposed launch strategy begins with a focused municipal ward pilot addressing common civic issues such as roads, drainage, sanitation and streetlights.

Initial outreach would include:

- Community demonstrations.
- Local-language awareness campaigns.
- QR-code posters at public locations.
- Resident welfare associations.
- Collaboration with local authorities.
- Community volunteers assisting first-time users.

The proposed growth strategy is to expand ward by ward, using citizen feedback and measurable service outcomes to guide future development.

## Sustainability

Our proposed sustainability model focuses on keeping civic complaint reporting accessible to citizens while exploring institutional partnerships for infrastructure management, administrative dashboards and service analytics.

## Future Scope

- Expanded regional language support
- Improved voice-assisted interactions
- Integration with existing municipal service systems
- Infrastructure issue mapping
- Advanced service analytics
- Improved notification and feedback mechanisms
- Expansion across additional civic service categories

## Our Vision

Our vision is to make civic services more accessible, transparent and accountable through voice-first technology.

Nirikshan Setu aims to build a connected public service ecosystem where citizens can communicate problems more easily and responsible authorities can coordinate their resolution more effectively.

## Hackathon

**Event:** Scaler × Flow — Build for Bharat

**Theme:** Public Infrastructure and Civic Services

**Project:** Nirikshan Setu

---

**Nirikshan Setu — Speak your complaint. Track it to resolution.**

*Built for Bharat. Designed for people.*
