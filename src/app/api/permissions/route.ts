import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import dbConnect from '@/lib/db';
import { UserProjectRole } from '@/lib/models';
import { ProjectRole, Permission } from '@/lib/permissions';

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const searchParams = request.nextUrl.searchParams;
  const action = searchParams.get('action');
  const projectId = searchParams.get('projectId');
  const targetUserId = searchParams.get('userId') || userId;
  const role = searchParams.get('role');
  const permissionParam = searchParams.get('permission');
  const resourceOwnerId = searchParams.get('resourceOwnerId');

  if (!projectId) {
    return NextResponse.json({ error: 'Project ID is required' }, { status: 400 });
  }

  try {
    await dbConnect();

    // Check if user has access to a project
    if (action === 'hasAccess') {
      const userRole = await UserProjectRole.findOne({
        projectId,
        userId: targetUserId
      });
      
      return NextResponse.json({ hasAccess: !!userRole });
    }

    // Get user's role in a project
    if (action === 'getRole') {
      const userRole = await UserProjectRole.findOne({
        projectId,
        userId: targetUserId
      });
      
      return NextResponse.json({ role: userRole ? userRole.role : null });
    }

    // Check if user is the owner of a project
    if (action === 'isOwner') {
      const userRole = await UserProjectRole.findOne({
        projectId,
        userId: targetUserId,
        role: ProjectRole.OWNER
      });
      
      return NextResponse.json({ isOwner: !!userRole });
    }

    // Check if user has a specific role in a project
    if (action === 'hasRole' && role) {
      const userRole = await UserProjectRole.findOne({
        projectId,
        userId: targetUserId,
        role
      });
      
      return NextResponse.json({ hasRole: !!userRole });
    }

    // Check if user has a specific permission in a project
    if (action === 'hasPermission' && permissionParam) {
      // Role hierarchy for permission checks
      const roleHierarchy = {
        [ProjectRole.OWNER]: 3,
        [ProjectRole.EDITOR]: 2,
        [ProjectRole.VIEWER]: 1
      };

      // Map permissions to minimum required role level
      const permissionRequirements: Record<string, number> = {
        'view_project': roleHierarchy[ProjectRole.VIEWER],
        'edit_project': roleHierarchy[ProjectRole.OWNER],
        'delete_project': roleHierarchy[ProjectRole.OWNER],
        'manage_roles': roleHierarchy[ProjectRole.OWNER],
        'create_spec': roleHierarchy[ProjectRole.EDITOR],
        'edit_spec': roleHierarchy[ProjectRole.EDITOR],
        'delete_spec': roleHierarchy[ProjectRole.OWNER],
        'add_comment': roleHierarchy[ProjectRole.VIEWER],
        'delete_comment': roleHierarchy[ProjectRole.EDITOR],
        'upload_file': roleHierarchy[ProjectRole.EDITOR],
        'delete_file': roleHierarchy[ProjectRole.EDITOR]
      };

      // Special case: User can always delete their own comments or files
      if (
        (permissionParam === 'delete_comment' || permissionParam === 'delete_file') && 
        resourceOwnerId && 
        resourceOwnerId === targetUserId
      ) {
        return NextResponse.json({ hasPermission: true });
      }
      
      const userRole = await UserProjectRole.findOne({
        projectId,
        userId: targetUserId
      });
      
      if (!userRole) {
        return NextResponse.json({ hasPermission: false });
      }
      
      const userRoleLevel = roleHierarchy[userRole.role as ProjectRole] || 0;
      const requiredLevel = permissionRequirements[permissionParam] || Infinity;
      
      return NextResponse.json({ hasPermission: userRoleLevel >= requiredLevel });
    }

    return NextResponse.json({ error: 'Invalid action or missing parameters' }, { status: 400 });
  } catch (error: any) {
    console.error('Permissions API error:', error);
    return NextResponse.json({ error: error.message || 'Failed to check permissions' }, { status: 500 });
  }
} 