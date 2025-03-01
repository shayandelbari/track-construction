# Track Construction

A construction project management application built with Next.js, MongoDB, and Clerk authentication.

## Features Checklist

- [x] Authentication with Clerk
- [ ] User permissions system (Owner, Editor, Viewer roles)
- [ ] Project management
  - [ ] Create, view, edit, delete projects
  - [ ] Manage project members and roles
- [ ] Specifications tracking
  - [ ] Create, view, edit, delete specs
  - [ ] Status tracking and updates
  - [ ] Location tagging
- [ ] Comments system
  - [ ] Messaging-style interface with infinite scroll
  - [ ] Support for text messages and single file attachments
  - [ ] Real-time updates for new messages
  - [ ] File type restrictions (JPG, PNG, PDF, DOC, DOCX)
  - [ ] Maximum file size limit (10MB)
  - [ ] Immutable messages (no editing/deleting)
- [ ] File management
  - [ ] Upload files to projects or specs
  - [ ] Download and delete files
- [ ] Toast notification system

## Getting Started

### Prerequisites

- Node.js 18.x or newer
- MongoDB database (local or Atlas)
- Clerk account for authentication

### Environment Setup

Create a `.env` file in the root directory with the following:

```
MONGODB_URI=your_mongodb_connection_string
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
```

### Installation

```bash
# Install dependencies
npm install

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Project Structure

- `/src/app` - Next.js App Router pages and API routes
- `/src/components` - Reusable UI components
- `/src/lib` - Utility functions, models, and business logic
  - `/lib/models` - MongoDB schema definitions
  - `/lib/api.ts` - Client-side API functions
  - `/lib/permissions.ts` - Permission system
  - `/lib/toasts.ts` - Toast notification system

## Technologies Used

- **Frontend**: Next.js, React, TailwindCSS, Flowbite
- **Backend**: Next.js API Routes, MongoDB with Mongoose
- **Authentication**: Clerk
- **Styling**: TailwindCSS, Flowbite React
- **Icons**: Heroicons

## Deployment

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
