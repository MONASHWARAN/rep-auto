# replit.md

## Overview

This is a comprehensive report automation system that integrates with multiple third-party services to generate and distribute automated reports. The application connects to TestRail (test management), JIRA (issue tracking), and Quip (document collaboration) to aggregate data and send email reports via Microsoft Graph API. It features a React frontend with a modern dashboard interface and an Express.js backend with scheduled report generation capabilities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: TanStack Query for server state management
- **Routing**: Wouter for client-side routing
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Scheduling**: node-cron for automated report generation
- **Session Management**: PostgreSQL-backed sessions using connect-pg-simple
- **API Design**: RESTful endpoints with structured error handling and logging middleware

### Database Schema
- **Users**: Authentication and user management
- **Configurations**: API credentials and automation settings for each integration
- **Reports**: Generated report metadata and execution history
- **System Logs**: Application logs with different severity levels
- **API Status**: Health monitoring for external service connections

### Authentication & Authorization
- Simple username/password authentication
- Session-based authentication with PostgreSQL session store
- Configuration management with role-based access to sensitive API credentials

### Service Integration Architecture
- **TestRail Service**: Fetches test execution data and calculates pass/fail rates
- **JIRA Service**: Retrieves issue data using JQL queries for bug tracking
- **Quip Service**: Accesses document data for collaboration metrics
- **Email Service**: Microsoft Graph API integration for automated email delivery
- **Scheduler Service**: Cron-based automation with configurable frequency and business day filtering

### Data Processing Pipeline
1. Configuration validation and service initialization
2. Parallel data fetching from all configured APIs
3. Data aggregation and report generation
4. Email formatting with optional charts and visualizations
5. Delivery tracking and error handling with retry mechanisms

## External Dependencies

### Core Infrastructure
- **Database**: PostgreSQL (via Neon serverless)
- **ORM**: Drizzle with migrations support
- **Process Management**: Node.js with ES modules

### Third-Party API Integrations
- **TestRail API**: Test case management and execution results
- **JIRA REST API**: Issue tracking and project management data
- **Quip API**: Document collaboration and access metrics
- **Microsoft Graph API**: Email delivery via Office 365

### Development Tools
- **Vite**: Development server and build tooling with React plugin
- **Replit Integration**: Development environment with cartographer and error overlay plugins
- **TypeScript**: Type safety across frontend, backend, and shared schemas

### UI Component Libraries
- **Radix UI**: Accessible component primitives for forms, dialogs, and navigation
- **Lucide React**: Icon library for consistent iconography
- **TailwindCSS**: Utility-first styling with custom design system

### Utility Libraries
- **Axios**: HTTP client for API requests with timeout and error handling
- **date-fns**: Date manipulation and formatting
- **Zod**: Schema validation for forms and API data
- **class-variance-authority**: Component variant management