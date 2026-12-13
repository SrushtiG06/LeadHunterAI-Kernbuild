# KernBuild — LeadHunter AI

> **AI-Powered Lead Generation & Business Development System**

**Project Name:** LeadHunter AI  
**Organization:** KernBuild  
**Project Type:** Internal Business Development Tool  
**Current Phase:** All phases implemented; deployment pending
**Status:** In Development

---

## 1. Project Overview

LeadHunter AI is an internal AI-powered lead generation and business development platform developed for KernBuild.

The system aims to automate the process of discovering potential client companies, researching their business activities, identifying key decision-makers, finding development opportunities, and generating personalized outreach emails.

By combining AI-powered research, automated lead enrichment, intelligent scoring, and CRM functionality, LeadHunter AI will help KernBuild streamline its business development process and reduce manual research efforts.

### Main Objectives

- Discover potential client companies automatically.
- Collect and organize company information.
- Research companies using AI.
- Identify founders and key decision-makers.
- Detect potential software and development opportunities.
- Rank leads based on their business potential.
- Generate personalized outreach emails.
- Track leads throughout the sales pipeline.

## 2. Problem Statement

Finding potential clients currently involves several manual activities:

- Searching for companies across multiple platforms.
- Visiting company websites and researching their services.
- Identifying founders and decision-makers.
- Understanding business requirements and development opportunities.
- Preparing personalized outreach emails.
- Maintaining lead information and tracking communication.

These activities consume significant time and effort.

**Proposed Solution:** LeadHunter AI will automate most of these activities through an integrated AI-powered platform, allowing the KernBuild team to focus more on connecting with potential clients and converting leads into business opportunities.

## 3. Core Features

### 3.1 Company Discovery

- Discover potential client companies.
- Search companies based on industry, location, and other criteria.
- Identify businesses that may need software development services.

### 3.2 Lead Enrichment

Automatically collect and organize:

- Company name and website.
- Industry and business category.
- Company size.
- Location.
- Founder and decision-maker information.
- Available business contact details.

### 3.3 AI Research Agent

The AI research agent will:

- Analyze company websites.
- Generate company summaries.
- Identify founders and key decision-makers.
- Understand the company's services and business model.
- Detect possible software development opportunities.

### 3.4 Lead Scoring Engine

Assign each lead a score between 0 and 100 based on its potential value.

The scoring system will consider:

- Industry relevance.
- Business requirements.
- Potential development opportunities.
- Company size.
- Availability of contact information.
- Overall business potential.

### 3.5 AI Email Generation

- Generate personalized outreach emails.
- Use company research to customize messages.
- Allow users to edit generated emails.
- Copy email content for external use.

### 3.6 CRM and Lead Management

Track leads through the following pipeline:

**New → Contacted → In Talks → Won / Lost**

Users will be able to view, organize, and update lead statuses.

## 4. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Programming Language | TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Icons | lucide-react |
| Backend | FastAPI with Firebase auth, rate limits and tests |
| AI Integration | OpenAI API / Claude API |
| Database | Phase 3 — PostgreSQL or SQLite via SQLAlchemy, Alembic migrations |
| ORM | SQLAlchemy |
| Containerization | Docker |
| Initial Deployment | Render |
| Future Deployment | AWS |

## 5. System Architecture

The application follows a frontend-backend architecture.

### Data Flow

1. User performs an action through the React interface.
2. Frontend sends a request to the FastAPI backend.
3. Backend initiates the required research process.
4. Website scraper collects company information.
5. AI research agent analyzes the collected information.
6. Founder lookup identifies potential decision-makers.
7. Opportunity detection identifies possible development requirements.
8. Lead scoring engine calculates the lead score.
9. Lead information is saved in PostgreSQL.
10. Backend returns the results to the frontend.

### Architecture Flow

```text
             USER
               |
               v
        REACT FRONTEND
               |
               v
         FASTAPI BACKEND
               |
       +-------+-------+
       |       |       |
       v       v       v
    Scraper   AI    Founder
            Research  Lookup
               |
               v
       Opportunity Detection
               |
               v
        Lead Scoring Engine
               |
               v
          PostgreSQL
               |
               v
       Results to Frontend
               |
       +-------+-------+
       |       |       |
       v       v       v
    Dashboard Leads  AI Emails
```

## 6. Project Folder Structure

```text
leadhunter-ai/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── GlassCard.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── ScoreBadge.tsx
│   │   │   ├── StatCard.tsx
│   │   │   └── Button.tsx
│   │   │
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Leads.tsx
│   │   │   ├── LeadDetail.tsx
│   │   │   ├── Emails.tsx
│   │   │   ├── CRM.tsx
│   │   │   └── Settings.tsx
│   │   │
│   │   ├── layouts/
│   │   │   └── AppLayout.tsx
│   │   │
│   │   ├── data/
│   │   │   └── mockLeads.ts
│   │   │
│   │   ├── types/
│   │   │   └── index.ts
│   │   │
│   │   ├── lib/
│   │   │   └── api.ts
│   │   │
│   │   ├── App.tsx
│   │   └── main.tsx
│   │
│   └── package.json
│
├── backend/
│   └── app/
│       ├── main.py
│       ├── routes/
│       │   ├── leads.py
│       │   └── ai.py
│       ├── services/
│       │   ├── scraper.py
│       │   ├── ai_research.py
│       │   ├── scoring.py
│       │   └── email_gen.py
│       └── models/
│
├── docker-compose.yml
└── PROJECT.md
```

## 7. Design System — Glassmorphism

The application will use a modern glassmorphism design with a premium burgundy and cream color palette.

### 7.1 Color Palette

| Color Name | Hex Code | Purpose |
|---|---|---|
| Frosted Cosmic Latte | `#FFF8E7` | Glass panels and primary text |
| Mocha Cream | `#D2B48C` | Secondary surfaces and accents |
| Deep Burgundy | `#5A1528` | Background and highlights |
| Burgundy Dark | `#3A0C19` | Darkest background shade |

### 7.2 Tailwind Color Configuration

```javascript
colors: {
  latte: '#FFF8E7',
  mocha: '#D2B48C',
  burgundy: {
    DEFAULT: '#5A1528',
    dark: '#3A0C19',
  },
}
```

### 7.3 Design Guidelines

**Page Background**

- Gradient from Burgundy Dark to Deep Burgundy to Mocha.
- Maintain a consistent dark, premium appearance.

**Glass Cards**

- Background: `bg-latte/15`
- Backdrop blur: `backdrop-blur-xl`
- Border: `border border-latte/30`
- Rounded corners: `rounded-2xl`
- Shadow: `shadow-lg`

**Typography**

- Primary text: Frosted Cosmic Latte.
- Secondary text: Mocha Cream.
- Use one consistent font family, preferably Inter or Poppins.

**Buttons**

- Burgundy background.
- Latte-colored text.
- Subtle transparent borders.
- Smooth hover transitions.

**Hover Effects**

- Slightly increase glass opacity.
- Use smooth transitions.
- Avoid excessive animations.

**Overall Design**

- Clean and minimal interface.
- Generous spacing.
- Consistent rounded corners.
- Soft shadows and subtle transparency.
- Fully responsive layouts.

## 8. Application Screens

### 8.1 Dashboard

The main overview of the application.

Components:

- Total Leads.
- Hot Leads.
- Emails Sent.
- Win Rate.
- Recent Leads List.
- Pipeline Summary.

### 8.2 Leads

A centralized page for managing potential clients.

Features:

- Search leads.
- Filter by industry, location, score, and status.
- Display company information.
- View lead scores.
- Open individual lead details.

### 8.3 Lead Detail

Displays detailed information about a selected company.

Sections:

- Company Information.
- Company Summary.
- Founder / Decision-Maker Details.
- Contact Information.
- Identified Opportunities.
- Lead Score and Score Breakdown.
- Generate Email Button.

### 8.4 Emails

Manage AI-generated outreach emails.

Features:

- View generated emails.
- Edit email content.
- Copy email content.
- Associate emails with leads.

### 8.5 CRM

A Kanban-style lead management board.

Columns:

- New.
- Contacted.
- In Talks.
- Won.
- Lost.

Users can track and update lead progress.

### 8.6 Settings

Application configuration page.

Planned features:

- API key configuration.
- Lead scoring rules.
- Application preferences.

Settings will initially contain placeholders during Phase 1.

## 9. Data Models

### Lead Type

```typescript
export interface Lead {
  id: string;
  companyName: string;
  website: string;
  industry: string;
  location: string;
  size: string;
  summary: string;
  founderName: string;
  founderRole: string;
  contactEmail: string;
  opportunities: string[];
  score: number;
  status: 'New' | 'Contacted' | 'In Talks' | 'Won' | 'Lost';
  createdAt: string;
}
```

### Additional Planned Types

- Company
- Contact
- Email

These types will be expanded as backend development progresses.

## 10. Development Roadmap

Development will follow a phased approach. Each phase must be completed and tested before moving to the next.

### Phase 1 — Frontend Development

**Objective:** Build the complete frontend using mock data.

Tasks:

- Set up React, TypeScript, and Vite.
- Configure Tailwind CSS.
- Set up React Router.
- Implement the glassmorphism design system.
- Build the application layout.
- Create the sidebar and header.
- Build the dashboard.
- Add mock lead data.
- Ensure responsive design.

**Current Task:** Build the AppLayout, glass sidebar, glass header, and dashboard with four statistic cards and a recent leads section.

### Phase 2 — Backend Development

**Objective:** Build the basic FastAPI backend.

Tasks:

- Set up FastAPI.
- Create lead routes.
- Implement GET `/leads`.
- Implement POST `/leads`.
- Implement GET `/leads/{id}`.
- Connect frontend API calls.

### Phase 3 — Database Integration

**Objective:** Connect PostgreSQL.

Tasks:

- Configure PostgreSQL.
- Set up SQLAlchemy ORM.
- Create database models.
- Implement database connections.
- Store and retrieve lead information.

### Phase 4 — AI Integration

**Objective:** Implement AI-powered research and email generation.

Tasks:

- Website scraping.
- Company summarization.
- Founder and decision-maker lookup.
- Opportunity detection.
- Personalized email generation.
- AI API integration.

### Phase 5 — Lead Scoring Engine

**Objective:** Automatically evaluate potential clients.

Tasks:

- Implement rule-based scoring.
- Define scoring criteria and weights.
- Calculate scores between 0 and 100.
- Display score breakdowns.
- Improve scoring intelligence over time.

### Phase 6 — Docker and Deployment

**Objective:** Prepare the application for deployment.

Tasks:

- Configure Docker.
- Create Docker Compose configuration.
- Test frontend and backend integration.
- Deploy initial version to Render.
- Plan future migration to AWS.

## 11. Current Development Status

| Feature | Status |
|---|---|
| Project planning | Completed |
| Technology selection | Completed |
| Design system | Defined |
| Folder structure | Defined |
| Frontend setup | Phase 1 |
| AppLayout | Pending |
| Sidebar | Pending |
| Header | Pending |
| Dashboard | Pending |
| Mock data | Pending |
| Backend | FastAPI with Firebase auth, rate limits and tests |
| Database | Phase 3 — PostgreSQL or SQLite via SQLAlchemy, Alembic migrations |
| AI integration | Phase 4 — OpenAI research and emails, Serper discovery |
| Lead scoring | Phase 5 — weighted engine with breakdown and editable rules complete |
| Deployment | Docker ready; hosting left to the team |

## 12. Coding Standards and Development Rules

All development must follow these rules:

1. Use TypeScript throughout the frontend.
2. Avoid `any`; define proper interfaces and types.
3. Build small, reusable components.
4. Use Tailwind CSS for styling.
5. Avoid separate CSS files except for essential base configuration.
6. Use mock data until backend integration is ready.
7. Keep frontend and backend code organized.
8. Make the application responsive for desktop, tablet, and mobile.
9. Maintain consistent design and component styling.
10. Test each development phase before proceeding.
11. Keep API keys and sensitive credentials out of frontend source code.
12. Write clean, readable, and maintainable code.

## 13. Expected Outcome

The final product will be an integrated AI-powered business development platform for KernBuild.

LeadHunter AI will help the team:

- Discover potential clients.
- Automate company research.
- Identify decision-makers.
- Find software development opportunities.
- Prioritize promising leads.
- Generate personalized outreach emails.
- Manage business development activities through a centralized CRM.

### Long-Term Vision

Build a smart, scalable, and efficient AI-powered lead generation system that minimizes manual research and helps KernBuild discover and convert more business opportunities.

---

**Project:** KernBuild — LeadHunter AI  
**Documentation:** `PROJECT.md`  
**Development Approach:** Phased Development  
**Current Focus:** Phase 1 — Frontend App Shell
