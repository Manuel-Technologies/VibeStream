# Overview

Vibegram is a modern social media application built as a full-stack web platform that enables users to connect, communicate, and share content. The application features real-time messaging, audio/video calling capabilities, social networking features like friend connections and post sharing, and comprehensive user management with admin controls. It's designed as a mobile-first progressive web application with a clean, modern interface.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client is built with React 18 using TypeScript and follows a component-based architecture. The UI is constructed using shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling. The application uses Wouter for client-side routing and TanStack Query for server state management. The frontend is optimized for mobile devices with a bottom navigation pattern and responsive design.

## Backend Architecture
The server uses Express.js with TypeScript running on Node.js. It follows a REST API pattern with WebSocket support for real-time features. The server handles authentication through Replit's OIDC system with session management using express-session. The architecture separates concerns with dedicated modules for database operations (storage), authentication, routing, and WebSocket handling.

## Database Design
The application uses PostgreSQL as the primary database with Drizzle ORM for type-safe database operations. The schema includes tables for users, friendships, posts, messages, calls, notifications, and sessions. The database supports complex social networking relationships with friendship statuses, message threading, and notification systems.

## Real-time Communication
WebSocket connections handle real-time messaging, call signaling, and live updates. The system implements WebRTC for peer-to-peer audio and video calling with STUN servers for NAT traversal. Socket connections are managed per user with automatic reconnection and presence tracking.

## Authentication & Authorization
The system uses Replit's OpenID Connect (OIDC) for authentication with passport.js integration. Sessions are stored in PostgreSQL using connect-pg-simple. The application includes role-based access control with admin privileges and user banning capabilities.

## State Management
Client-side state is managed through TanStack Query for server state and React hooks for local component state. The application implements optimistic updates for better user experience and real-time synchronization through WebSocket events.

# External Dependencies

## Core Framework Dependencies
- **React 18** - Frontend framework with hooks and modern patterns
- **Express.js** - Backend web server framework
- **TypeScript** - Type safety across the entire application
- **Vite** - Build tool and development server

## UI and Styling
- **Radix UI** - Headless UI components for accessibility
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** - Pre-built component library
- **Lucide React** - Icon library

## Database and ORM
- **PostgreSQL** - Primary database (via Neon serverless)
- **Drizzle ORM** - Type-safe database operations
- **@neondatabase/serverless** - Serverless PostgreSQL connection

## Authentication
- **Replit OIDC** - Authentication provider
- **Passport.js** - Authentication middleware
- **express-session** - Session management

## Real-time Features
- **WebSocket (ws)** - Real-time communication
- **WebRTC** - Peer-to-peer audio/video calling

## State Management
- **TanStack Query** - Server state management and caching
- **React Hook Form** - Form state management

## Development Tools
- **Wouter** - Lightweight client-side routing
- **date-fns** - Date manipulation utilities
- **class-variance-authority** - Component variant management