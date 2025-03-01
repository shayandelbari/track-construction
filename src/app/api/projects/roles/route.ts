import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import dbConnect from '@/lib/db';
import { UserProjectRole } from '@/lib/models';
import { 
  hasPermission, 
  Permission, 
  getPermissionError,
  getUserProjectRole
} from '@/lib/permissions';
import { isValidObjectId } from 'mongoose';

// Get all roles for a project or a specific user's role
export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const targetUserId = searchParams.get('userId');
    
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
    
    // Check if user has VIEW_PROJECT permission
    const canView = await hasPermission(projectId, userId, Permission.VIEW_PROJECT);
    
    if (!canView) {
      return NextResponse.json(
        { error: getPermissionError(Permission.VIEW_PROJECT) },
        { status: 403 }
      );
    }

    // If targetUserId is provided, get specific user's role
    if (targetUserId) {
      const role = await UserProjectRole.findOne({ projectId, userId: targetUserId });
      
      if (!role) {
        return NextResponse.json(
          { error: 'Not found: User role does not exist' },
          { status: 404 }
        );
      }

      return NextResponse.json({ role }, { status: 200 });
    }
    
    // Get all roles for the project
    const roles = await UserProjectRole.find({ projectId });
    
    // Get requesting user's role
    const userRole = await getUserProjectRole(projectId, userId);
    
    return NextResponse.json({ 
      roles,
      userRole,
      permissions: {
        canManageRoles: await hasPermission(projectId, userId, Permission.MANAGE_ROLES)
      }
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching project roles:', error);
    return NextResponse.json(
      { error: 'Failed to fetch project roles' },
      { status: 500 }
    );
  }
}

// Update or create a user's role
export async function PUT(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const targetUserId = searchParams.get('userId');
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Validate required parameters
    if (!projectId || !targetUserId) {
      return NextResponse.json(
        { error: 'Bad request: Project ID and User ID are required' },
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
    
    // Check if user has MANAGE_ROLES permission
    const canManageRoles = await hasPermission(projectId, userId, Permission.MANAGE_ROLES);
    
    if (!canManageRoles) {
      return NextResponse.json(
        { error: getPermissionError(Permission.MANAGE_ROLES) },
        { status: 403 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    const { role } = body;
    
    // Validate role
    if (!role) {
      return NextResponse.json(
        { error: 'Bad request: Role is required' },
        { status: 400 }
      );
    }
    
    // Update or create role
    const updatedRole = await UserProjectRole.findOneAndUpdate(
      { projectId, userId: targetUserId },
      { role },
      { upsert: true, new: true }
    );
    
    return NextResponse.json({ role: updatedRole }, { status: 200 });
  } catch (error) {
    console.error('Error updating user role:', error);
    return NextResponse.json(
      { error: 'Failed to update user role' },
      { status: 500 }
    );
  }
}

// Delete a user's role
export async function DELETE(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const targetUserId = searchParams.get('userId');
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Validate required parameters
    if (!projectId || !targetUserId) {
      return NextResponse.json(
        { error: 'Bad request: Project ID and User ID are required' },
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
    
    // Check if user has MANAGE_ROLES permission
    const canManageRoles = await hasPermission(projectId, userId, Permission.MANAGE_ROLES);
    
    if (!canManageRoles) {
      return NextResponse.json(
        { error: getPermissionError(Permission.MANAGE_ROLES) },
        { status: 403 }
      );
    }
    
    // Prevent removing the last owner
    const isLastOwner = await UserProjectRole.countDocuments({ 
      projectId, 
      role: 'owner'
    }) === 1 && (await UserProjectRole.findOne({ 
      projectId, 
      userId: targetUserId 
    }))?.role === 'owner';
    
    if (isLastOwner) {
      return NextResponse.json(
        { error: 'Bad request: Cannot remove the last owner' },
        { status: 400 }
      );
    }
    
    // Delete role
    const deletedRole = await UserProjectRole.findOneAndDelete({ 
      projectId, 
      userId: targetUserId 
    });
    
    if (!deletedRole) {
      return NextResponse.json(
        { error: 'Not found: User role does not exist' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { message: 'User role deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting user role:', error);
    return NextResponse.json(
      { error: 'Failed to delete user role' },
      { status: 500 }
    );
  }
} 