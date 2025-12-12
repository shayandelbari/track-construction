import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import dbConnect from '@/lib/db';
import { Project, UserProjectRole } from '@/lib/models';

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    const { name, summary } = body;
    
    // Validate required fields
    if (!name || !summary) {
      return NextResponse.json(
        { error: 'Bad request: Missing required fields' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Create project
    const project = await Project.create({
      name,
      summary,
      creatorId: userId,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    
    // Create owner role for the user
    await UserProjectRole.create({
      projectId: project._id,
      userId: userId,
      role: 'owner'
    });
    
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    console.error('Error creating project:', error);
    return NextResponse.json(
      { error: 'Failed to create project' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Get user's project roles
    const userRoles = await UserProjectRole.find({ userId });
    const projectIds = userRoles.map(role => role.projectId);
    
    // Get projects the user has access to
    const projects = await Project.find({
      _id: { $in: projectIds }
    }).sort({ updatedAt: -1 });

    if (projectId) {
      const project = await Project.findById(projectId);
      return NextResponse.json({ project }, { status: 200 });
    }
    
    return NextResponse.json({ projects }, { status: 200 });
  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { userId } = await auth();
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Get projectId from query params
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');

    if (!projectId) {
      return NextResponse.json(
        { error: 'Bad request: Project ID is required' },
        { status: 400 }
      );
    }

    // Parse request body
    const body = await req.json();
    const { name, summary } = body;

    // Validate required fields
    if (!name || !summary) {
      return NextResponse.json(
        { error: 'Bad request: Name and summary are required' },
        { status: 400 }
      );
    }

    // Connect to database
    await dbConnect();

    // Check if user has owner role for this project
    const userRole = await UserProjectRole.findOne({
      projectId,
      userId,
      role: 'owner'
    });

    if (!userRole) {
      return NextResponse.json(
        { error: 'Forbidden: Only project owners can edit projects' },
        { status: 403 }
      );
    }

    // Update project
    const project = await Project.findByIdAndUpdate(
      projectId,
      {
        name,
        summary,
        updatedAt: new Date()
      },
      { new: true }
    );

    if (!project) {
      return NextResponse.json(
        { error: 'Not found: Project not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ project }, { status: 200 });
  } catch (error) {
    console.error('Error updating project:', error);
    return NextResponse.json(
      { error: 'Failed to update project' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { userId } = await auth();
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Get projectId from query params
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');

    if (!projectId) {
      return NextResponse.json(
        { error: 'Bad request: Project ID is required' },
        { status: 400 }
      );
    }

    // Connect to database
    await dbConnect();

    // Check if user has owner role for this project
    const userRole = await UserProjectRole.findOne({
      projectId,
      userId,
      role: 'owner'
    });

    if (!userRole) {
      return NextResponse.json(
        { error: 'Forbidden: Only project owners can delete projects' },
        { status: 403 }
      );
    }

    // Delete project and all associated roles
    await Promise.all([
      Project.findByIdAndDelete(projectId),
      UserProjectRole.deleteMany({ projectId })
    ]);

    return NextResponse.json(
      { message: 'Project deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting project:', error);
    return NextResponse.json(
      { error: 'Failed to delete project' },
      { status: 500 }
    );
  }
}
