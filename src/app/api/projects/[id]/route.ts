import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import dbConnect from '@/lib/db';
import { Project, UserProjectRole } from '@/lib/models';
import { isValidObjectId } from 'mongoose';
import { 
  hasProjectAccess, 
  hasPermission, 
  Permission, 
  getPermissionError 
} from '@/lib/permissions';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { userId } = auth();
    const { id: projectId } = params;
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }
    
    // Validate project ID
    if (!isValidObjectId(projectId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid project ID' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Check if user has VIEW permission
    const canView = await hasPermission(projectId, userId, Permission.VIEW_PROJECT);
    
    if (!canView) {
      return NextResponse.json(
        { error: getPermissionError(Permission.VIEW_PROJECT) },
        { status: 403 }
      );
    }
    
    // Get project
    const project = await Project.findById(projectId);
    
    if (!project) {
      return NextResponse.json(
        { error: 'Not found: Project does not exist' },
        { status: 404 }
      );
    }
    
    // Get user role to include in response
    const userRole = await UserProjectRole.findOne({
      projectId,
      userId
    });
    
    return NextResponse.json({ 
      project,
      role: userRole?.role // Include the user's role in the response
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching project:', error);
    return NextResponse.json(
      { error: 'Failed to fetch project' },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { userId } = auth();
    const { id: projectId } = params;
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }
    
    // Validate project ID
    if (!isValidObjectId(projectId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid project ID' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Check if user has EDIT_PROJECT permission
    const canEdit = await hasPermission(projectId, userId, Permission.EDIT_PROJECT);
    
    if (!canEdit) {
      return NextResponse.json(
        { error: getPermissionError(Permission.EDIT_PROJECT) },
        { status: 403 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    const { name, summary } = body;
    
    // Validate required fields
    if (!name && !summary) {
      return NextResponse.json(
        { error: 'Bad request: No fields to update' },
        { status: 400 }
      );
    }
    
    // Update project
    const updatedProject = await Project.findByIdAndUpdate(
      projectId,
      {
        ...(name && { name }),
        ...(summary && { summary }),
        updatedAt: new Date()
      },
      { new: true }
    );
    
    if (!updatedProject) {
      return NextResponse.json(
        { error: 'Not found: Project does not exist' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ project: updatedProject }, { status: 200 });
  } catch (error) {
    console.error('Error updating project:', error);
    return NextResponse.json(
      { error: 'Failed to update project' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { userId } = auth();
    const { id: projectId } = params;
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }
    
    // Validate project ID
    if (!isValidObjectId(projectId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid project ID' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Check if user has DELETE_PROJECT permission
    const canDelete = await hasPermission(projectId, userId, Permission.DELETE_PROJECT);
    
    if (!canDelete) {
      return NextResponse.json(
        { error: getPermissionError(Permission.DELETE_PROJECT) },
        { status: 403 }
      );
    }
    
    // Delete project
    const deletedProject = await Project.findByIdAndDelete(projectId);
    
    if (!deletedProject) {
      return NextResponse.json(
        { error: 'Not found: Project does not exist' },
        { status: 404 }
      );
    }
    
    // Delete all user roles associated with the project
    await UserProjectRole.deleteMany({ projectId });
    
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