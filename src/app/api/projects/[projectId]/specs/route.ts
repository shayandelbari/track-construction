import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import dbConnect from '@/lib/db';
import { ProjectSpec, UserProjectRole } from '@/lib/models';
import { 
  hasPermission, 
  Permission, 
  getPermissionError, 
  getUserProjectRole 
} from '@/lib/permissions';
import { isValidObjectId } from 'mongoose';

// Get all specs for a project
export async function GET(
  req: NextRequest,
  { params }: { params: { projectId: string } }
) {
  try {
    const { userId } = auth();
    const { projectId } = params;
    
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
    
    // Check if user has VIEW_PROJECT permission
    const canView = await hasPermission(projectId, userId, Permission.VIEW_PROJECT);
    
    if (!canView) {
      return NextResponse.json(
        { error: getPermissionError(Permission.VIEW_PROJECT) },
        { status: 403 }
      );
    }
    
    // Get all specs for the project
    const specs = await ProjectSpec.find({ projectId }).sort({ updatedAt: -1 });
    
    // Get user role to include in response
    const userRole = await getUserProjectRole(projectId, userId);
    
    return NextResponse.json({ 
      specs,
      userRole, // Include user's role so frontend can manage permissions
      permissions: {
        canCreate: await hasPermission(projectId, userId, Permission.CREATE_SPEC),
        canEdit: await hasPermission(projectId, userId, Permission.EDIT_SPEC),
        canDelete: await hasPermission(projectId, userId, Permission.DELETE_SPEC)
      }
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching project specs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch project specs' },
      { status: 500 }
    );
  }
}

// Create a new spec
export async function POST(
  req: NextRequest,
  { params }: { params: { projectId: string } }
) {
  try {
    const { userId } = auth();
    const { projectId } = params;
    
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
    
    // Check if user has CREATE_SPEC permission
    const canCreate = await hasPermission(projectId, userId, Permission.CREATE_SPEC);
    
    if (!canCreate) {
      return NextResponse.json(
        { error: getPermissionError(Permission.CREATE_SPEC) },
        { status: 403 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    const { name, tag, location, status, dueDate, description, insights } = body;
    
    // Validate required fields
    if (!name || !tag || !location || !status || !dueDate || !description) {
      return NextResponse.json(
        { error: 'Bad request: Missing required fields' },
        { status: 400 }
      );
    }
    
    // Create spec
    const spec = await ProjectSpec.create({
      projectId,
      name,
      tag,
      location,
      status,
      dueDate: new Date(dueDate),
      description,
      insights: insights || '',
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    return NextResponse.json({ spec }, { status: 201 });
  } catch (error) {
    console.error('Error creating spec:', error);
    return NextResponse.json(
      { error: 'Failed to create spec' },
      { status: 500 }
    );
  }
}