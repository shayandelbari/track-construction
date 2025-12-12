import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import dbConnect from '@/lib/db';
import { ProjectSpec } from '@/lib/models';
import { 
  Permission, 
  getPermissionError,
  getAllProjectPermissions
} from '@/lib/permissions';
import { isValidObjectId } from 'mongoose';

// Get all specs for a project or a specific spec
export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const specId = searchParams.get('specId');
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }
    
    // Validate projectId is provided
    if (!projectId) {
      return NextResponse.json(
        { error: 'Bad request: Project ID is required' },
        { status: 400 }
      );
    }

    // Validate project ID format
    if (!isValidObjectId(projectId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid project ID' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Get all permissions at once
    const { permissions, role, hasAccess } = await getAllProjectPermissions(projectId, userId);
    
    if (!hasAccess || !permissions.view_project) {
      return NextResponse.json(
        { error: getPermissionError(Permission.VIEW_PROJECT) },
        { status: 403 }
      );
    }

    // If specId is provided, get specific spec
    if (specId) {
      if (!isValidObjectId(specId)) {
        return NextResponse.json(
          { error: 'Bad request: Invalid spec ID' },
          { status: 400 }
        );
      }

      const spec = await ProjectSpec.findOne({ _id: specId, projectId });
      
      if (!spec) {
        return NextResponse.json(
          { error: 'Not found: Spec does not exist' },
          { status: 404 }
        );
      }

      return NextResponse.json({ spec }, { status: 200 });
    }
    
    // Get all specs for the project
    const specs = await ProjectSpec.find({ projectId }).sort({ updatedAt: -1 });
    
    return NextResponse.json({ 
      specs,
      role,
      permissions: {
        canCreate: permissions.create_spec,
        canEdit: permissions.edit_spec,
        canDelete: permissions.delete_spec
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
export async function POST(req: NextRequest) {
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

    // Validate projectId is provided
    if (!projectId) {
      return NextResponse.json(
        { error: 'Bad request: Project ID is required' },
        { status: 400 }
      );
    }
    
    // Validate project ID format
    if (!isValidObjectId(projectId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid project ID' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Get all permissions at once
    const { permissions } = await getAllProjectPermissions(projectId, userId);
    
    if (!permissions.create_spec) {
      return NextResponse.json(
        { error: getPermissionError(Permission.CREATE_SPEC) },
        { status: 403 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    const { name, tag, location, status, dueDate, description, insights } = body;
    
    // Validate required fields
    if (!name || !tag || !location || !status) {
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
      dueDate: dueDate ? new Date(dueDate) : undefined,
      description: description || '',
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

// Update a spec
export async function PUT(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const specId = searchParams.get('specId');
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Validate IDs are provided
    if (!projectId || !specId) {
      return NextResponse.json(
        { error: 'Bad request: Project ID and Spec ID are required' },
        { status: 400 }
      );
    }

    // Validate ID formats
    if (!isValidObjectId(projectId) || !isValidObjectId(specId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid ID format' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Get all permissions at once
    const { permissions } = await getAllProjectPermissions(projectId, userId);
    
    if (!permissions.edit_spec) {
      return NextResponse.json(
        { error: getPermissionError(Permission.EDIT_SPEC) },
        { status: 403 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    const { name, tag, location, status, dueDate, description, insights } = body;
    
    // Update spec
    const updatedSpec = await ProjectSpec.findOneAndUpdate(
      { _id: specId, projectId },
      {
        ...(name && { name }),
        ...(tag && { tag }),
        ...(location && { location }),
        ...(status && { status }),
        ...(dueDate && { dueDate: new Date(dueDate) }),
        ...(description && { description }),
        ...(insights !== undefined && { insights }),
        updatedAt: new Date()
      },
      { new: true }
    );
    
    if (!updatedSpec) {
      return NextResponse.json(
        { error: 'Not found: Spec does not exist' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ spec: updatedSpec }, { status: 200 });
  } catch (error) {
    console.error('Error updating spec:', error);
    return NextResponse.json(
      { error: 'Failed to update spec' },
      { status: 500 }
    );
  }
}

// Delete a spec
export async function DELETE(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const specId = searchParams.get('specId');
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Validate IDs are provided
    if (!projectId || !specId) {
      return NextResponse.json(
        { error: 'Bad request: Project ID and Spec ID are required' },
        { status: 400 }
      );
    }

    // Validate ID formats
    if (!isValidObjectId(projectId) || !isValidObjectId(specId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid ID format' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Get all permissions at once
    const { permissions } = await getAllProjectPermissions(projectId, userId);
    
    if (!permissions.delete_spec) {
      return NextResponse.json(
        { error: getPermissionError(Permission.DELETE_SPEC) },
        { status: 403 }
      );
    }
    
    // Delete spec
    const deletedSpec = await ProjectSpec.findOneAndDelete({ _id: specId, projectId });
    
    if (!deletedSpec) {
      return NextResponse.json(
        { error: 'Not found: Spec does not exist' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { message: 'Spec deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting spec:', error);
    return NextResponse.json(
      { error: 'Failed to delete spec' },
      { status: 500 }
    );
  }
} 