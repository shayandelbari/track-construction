# Track Construction Project Management

A modern web application for managing construction projects, specifications, and team collaboration. Built with Next.js 14, TypeScript, and MongoDB.

## Features

### Project Management
- Create, view, edit, and delete construction projects
- Organize projects with names, summaries, and metadata
- Role-based access control (Owner, Editor, Viewer)
- Project sharing functionality with customizable access levels

### Specifications (Specs)
- Create and manage detailed specifications for each project
- Track spec status, due dates, and locations
- Add insights and descriptions to specs
- Categorize specs with tags
- Interactive spec panel with fullscreen support
- Real-time updates for spec changes

### Comments & Collaboration
- Real-time commenting system on specifications
- Edit and delete your own comments
- User avatars and names in comments
- Threaded discussions
- Role-based comment permissions (Viewers can view but not edit/delete)

### User Management
- Secure authentication via Clerk
- User roles and permissions:
  - Owner: Full access to project, can manage roles and share projects
  - Editor: Can edit specs, add comments, and upload files
  - Viewer: Can view specs, comments, and files but cannot modify
- Profile management
- Team member management with role-based sharing

### UI/UX
- Modern, responsive design
- Dark mode support
- Interactive modals and panels
- Real-time updates
- Toast notifications for actions
- Role-based UI elements (control buttons hidden for viewers)
- Fullscreen support for spec panels
- Smooth transitions and animations

### File Management
- Upload and manage files within projects and specifications
- Support for multiple file types:
  - Images (PNG, JPG, GIF, etc.)
  - Documents (PDF, DOC, DOCX)
  - Text files (TXT, MD, CSV)
  - Archives (ZIP, RAR, 7Z)
- Advanced file preview system:
  - Inline and modal preview modes
  - Fullscreen support
  - Download functionality
  - Responsive sizing and centering
  - Dark mode support
- Role-based file management (Viewers can view but not upload/delete)

### AI Features
- AI-powered project generation
- Automated specification creation
- Smart project analysis
- Context-aware suggestions

## Tech Stack

- **Frontend**:
  - Next.js 14 (App Router)
  - TypeScript
  - Tailwind CSS
  - Flowbite React Components
  - Heroicons

- **Backend**:
  - Next.js API Routes
  - MongoDB with Mongoose
  - Clerk Authentication

- **Development**:
  - ESLint
  - Prettier
  - PostCSS
  - TypeScript

## Getting Started

### Prerequisites

- Node.js 18.x or later
- MongoDB database
- Clerk account for authentication

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd track-construction
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   - Copy `.env.example` to `.env`
   - Fill in the required environment variables

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

### Environment Variables

Required environment variables are documented in `.env.example`. Make sure to set:
- `MONGODB_URI`: Your MongoDB connection string
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`: Clerk public key
- `CLERK_SECRET_KEY`: Clerk secret key
- `GEMINI_API_KEY`: Your Gemini API key for AI-powered features

## Project Structure

```
src/
├── app/                    # Next.js app router pages
│   ├── api/               # API routes
│   ├── dashboard/         # Dashboard page
│   └── projects/         # Project pages
├── components/            # React components
│   ├── SpecPanel/        # Specification panel component
│   ├── SpecTable/        # Specifications table component
│   ├── FileList/         # File list component
│   └── FilePreview/      # File preview component
├── lib/                   # Utility functions and shared code
│   ├── api/              # API client functions
│   ├── models/           # Mongoose models
│   └── permissions.ts    # Permission management
└── types/                # TypeScript type definitions
```

## API Routes

### Projects
- `GET /api/projects` - List all projects for authenticated user
- `GET /api/projects?projectId={id}` - Get a specific project
- `POST /api/projects` - Create a new project
  ```typescript
  body: { name: string, summary: string }
  ```
- `PUT /api/projects?projectId={id}` - Update a project
  ```typescript
  body: { name?: string, summary?: string }
  ```
- `DELETE /api/projects?projectId={id}` - Delete a project
- `POST /api/projects/share` - Share project with another user
  ```typescript
  body: { targetUserId: string, role: ProjectRole }
  ```

### Project Roles
- `GET /api/projects/roles?projectId={id}` - Get all roles for a project
- `POST /api/projects/roles?projectId={id}` - Add a user to project
  ```typescript
  body: { userId: string, role: string }
  ```
- `PUT /api/projects/roles?projectId={id}&userId={userId}` - Update user's role
  ```typescript
  body: { role: string }
  ```
- `DELETE /api/projects/roles?projectId={id}&userId={userId}` - Remove user from project

### Specifications
- `GET /api/projects/specs?projectId={id}` - List all specs for a project
- `GET /api/projects/specs?projectId={id}&specId={specId}` - Get a specific spec
- `POST /api/projects/specs?projectId={id}` - Create a new spec
  ```typescript
  body: {
    name: string;
    tag: string;
    location: string;
    status: string;
    dueDate: string | Date;
    description: string;
    insights?: string;
  }
  ```
- `PUT /api/projects/specs?projectId={id}&specId={specId}` - Update a spec
  ```typescript
  body: {
    name?: string;
    tag?: string;
    location?: string;
    status?: string;
    dueDate?: string | Date;
    description?: string;
    insights?: string;
  }
  ```
- `DELETE /api/projects/specs?projectId={id}&specId={specId}` - Delete a spec

### Comments
- `GET /api/projects/specs/comments?projectId={id}&specId={specId}` - Get comments for a spec
- `POST /api/projects/specs/comments?projectId={id}&specId={specId}` - Add a comment
  ```typescript
  body: { content: string }
  ```
- `PUT /api/projects/specs/comments?projectId={id}&specId={specId}&commentId={commentId}` - Update a comment
  ```typescript
  body: { content: string }
  ```
- `DELETE /api/projects/specs/comments?projectId={id}&specId={specId}&commentId={commentId}` - Delete a comment

### Files
- `GET /api/projects/files?projectId={id}` - Get all files for a project
- `GET /api/projects/files?projectId={id}&specId={specId}` - Get files for a spec
- `GET /api/projects/files?projectId={id}&fileId={fileId}` - Get a specific file
- `POST /api/projects/files?projectId={id}` - Upload a file
  ```typescript
  body: FormData with:
    - file: File (Supported types: images, PDFs, documents, text files, archives)
    - specId?: string (optional)
  ```
- `DELETE /api/projects/files?projectId={id}&fileId={fileId}` - Delete a file

### Permissions
- `GET /api/permissions?action=hasAccess&projectId={id}&userId={userId}` - Check if user has access
- `GET /api/permissions?action=getRole&projectId={id}&userId={userId}` - Get user's role
- `GET /api/permissions?action=isOwner&projectId={id}&userId={userId}` - Check if user is owner
- `GET /api/permissions?action=hasRole&projectId={id}&role={role}&userId={userId}` - Check if user has role
- `GET /api/permissions?action=hasPermission&projectId={id}&permission={permission}&userId={userId}&resourceOwnerId={resourceOwnerId}` - Check specific permission

All endpoints require authentication via Clerk. Include the authentication token in the Authorization header:
```typescript
headers: {
  'Authorization': `Bearer ${token}`,
  'Content-Type': 'application/json'
}
```

### AI Endpoints
- `POST /api/projects/handle-prompt` - Generate project and specifications
```typescript
body: { prompt: string }
```

## Authentication & Authorization

The application uses Clerk for authentication and implements a role-based access control system:

- **Owner**: 
  - Full access to project
  - Can manage roles and share projects
  - Can edit and delete project details
  - Can manage all specs, comments, and files

- **Editor**: 
  - Can edit specs
  - Can add, edit, and delete comments
  - Can upload and delete files
  - Cannot manage project roles or delete the project

- **Viewer**: 
  - Can view project details
  - Can view specs and their details
  - Can view comments and files
  - Cannot modify any content
  - Cannot upload files or add comments

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support, email [support@example.com](mailto:support@example.com) or open an issue in the repository.

## File Preview Features

The application includes a comprehensive file preview system:

### Supported File Types
- Images: Full preview with responsive sizing and centering
- PDFs: Embedded viewer with proper height handling
- Text Files: Syntax-highlighted preview for .txt, .md, and .csv files
- Other files: Download option

### Preview Modes
- Inline Preview: Compact view within discussions and file lists
- Modal Preview: Expandable view with fullscreen support
- Download Option: Direct file download for all file types

### UI/UX Features
- Responsive sizing for all preview types
- Proper centering for images in both inline and fullscreen modes
- Height constraints to maintain usability
- Dark mode support for all preview types
- Smooth transitions between preview modes

### Technical Details
- Lazy loading for better performance
- Text file content caching
- TypeScript strict mode compliant
- Accessible keyboard navigation
- Error handling for unsupported file types

## AI Integration

The application leverages AI for enhanced project management:

### Features
- Project Generation: Create detailed project structures from descriptions
- Specification Generation: Automatically generate project specifications
- Smart Analysis: AI-powered insights for project planning
- Context-Aware Suggestions: Intelligent recommendations based on project context

### Usage
1. Provide a project description
2. Configure generation options (number of specs, detail level)
3. Review and customize generated content
4. Fine-tune specifications as needed

### Technical Notes
- Requires valid GEMINI_API_KEY
- Implements rate limiting and error handling
- Supports customization of generation parameters
- Maintains data consistency with manual edits


