# Multi-Bank Statement Reconciliation Agent

## Overview

A full-stack web application that processes multiple bank statement CSV files using AI-powered parsing and transaction matching. The system accepts CSV uploads from different banks, standardizes the data format using Google's Gemini AI, and performs intelligent transaction reconciliation to identify matching debit/credit pairs across institutions.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for development
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent design
- **State Management**: React Query (TanStack Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **UI Components**: Comprehensive set of accessible components built on Radix UI primitives

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **File Handling**: Multer middleware for CSV file uploads with memory storage
- **API Design**: RESTful endpoints with structured error handling
- **Development**: Hot reloading with Vite integration for seamless development experience

### Database and Schema
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Database**: PostgreSQL (configured via Neon serverless)
- **Schema Design**: 
  - Users table for authentication
  - Transactions table storing standardized transaction data
  - Reconciliation sessions table for tracking processing results
- **Data Validation**: Zod schemas for type-safe data validation

### AI Integration
- **Provider**: Google Generative AI (Gemini 2.5 Flash)
- **Purpose**: Intelligent CSV parsing and data standardization
- **Approach**: Structured prompts with JSON schema validation to ensure consistent output format
- **Error Handling**: Graceful fallbacks for AI parsing failures

### Transaction Matching Algorithm
- **Strategy**: Amount and date-based matching with configurable tolerance
- **Logic**: Identifies corresponding debit/credit transactions across different banks
- **Output**: Grouped matched transactions with confidence scoring
- **Scalability**: Designed to handle multiple bank formats and transaction types

### File Processing Pipeline
1. **Upload**: Multiple CSV files accepted simultaneously via drag-and-drop or file picker
2. **Validation**: File type and size validation before processing
3. **AI Parsing**: Each CSV processed through Gemini AI for standardization
4. **Reconciliation**: Cross-bank transaction matching algorithm
5. **Results**: Interactive table display with filtering and export capabilities

### Development Tools
- **Build System**: Vite for fast development and optimized production builds
- **Type Safety**: Full TypeScript coverage with strict configuration
- **Code Quality**: ESBuild for production bundling
- **Development Experience**: Hot module replacement and error overlays

## External Dependencies

### Core Framework Dependencies
- **React Ecosystem**: React 18, React DOM, React Query for state management
- **Development Tools**: Vite, TypeScript, ESBuild for build tooling
- **UI Framework**: Tailwind CSS with shadcn/ui component system

### Backend Services
- **Database**: Neon PostgreSQL serverless database
- **ORM**: Drizzle ORM with Drizzle Kit for migrations
- **AI Service**: Google Generative AI (Gemini API) for intelligent CSV parsing

### UI Component Libraries
- **Base Components**: Radix UI primitives for accessibility
- **Styling**: Tailwind CSS with CSS variables for theming
- **Utilities**: Class Variance Authority for component variants, clsx for conditional classes

### File Handling and Processing
- **Upload Processing**: Multer for multipart form data handling
- **Date Utilities**: date-fns for date manipulation and formatting
- **Session Management**: connect-pg-simple for PostgreSQL session storage

### Development and Deployment
- **Runtime**: Node.js with ES modules support
- **Process Management**: tsx for TypeScript execution in development
- **Environment**: Replit-specific plugins for development environment integration