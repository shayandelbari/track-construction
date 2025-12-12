import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import dbConnect from '@/lib/db';
import { UserProjectRole } from '@/lib/models';
import { 
  Permission, 
  getPermissionError,
  getAllProjectPermissions
} from '@/lib/permissions';
import { permissionsApi } from '@/lib/api';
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
    
    // Get all permissions at once
    const { permissions, role, hasAccess } = await getAllProjectPermissions(projectId, userId);
    
    if (!hasAccess || !permissions.view_project) {
      return NextResponse.json(
        { error: getPermissionError(Permission.VIEW_PROJECT) },
        { status: 403 }
      );
    }

    // If targetUserId is provided, get specific user's role
    if (targetUserId) {
      const userRole = await UserProjectRole.findOne({ projectId, userId: targetUserId });
      
      if (!userRole) {
        return NextResponse.json(
          { error: 'Not found: User role does not exist' },
          { status: 404 }
        );
      }

      return NextResponse.json({ role: userRole }, { status: 200 });
    }
    
    // Get all roles for the project
    const roles = await UserProjectRole.find({ projectId });
    
    return NextResponse.json({ 
      roles,
      role,
      permissions: {
        canManageRoles: permissions.manage_roles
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
    
    // Get all permissions at once
    const { permissions } = await getAllProjectPermissions(projectId, userId);
    
    if (!permissions.manage_roles) {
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
    
    // Clear the permissions cache for the target user
    permissionsApi.clearCache(projectId, targetUserId);
    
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
    
    // Get all permissions at once
    const { permissions } = await getAllProjectPermissions(projectId, userId);
    
    if (!permissions.manage_roles) {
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
    
    // Clear the permissions cache for the target user
    permissionsApi.clearCache(projectId, targetUserId);
    
    return NextResponse.json(
      { message: 'Role deleted successfully' },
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