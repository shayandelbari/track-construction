import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import dbConnect from '@/lib/db';
import { UserProjectRole } from '@/lib/models';
import { isProjectOwner } from '@/lib/permissions';
import { isValidObjectId } from 'mongoose';

// Update a user's role
export async function PUT(
  req: NextRequest,
  { params }: { params: { projectId: string; userId: string } }
) {
  try {
    const { userId: currentUserId } = auth();
    const { projectId, userId: targetUserId } = params;
    
    // Check if user is authenticated
    if (!currentUserId) {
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
    
    // Check if user is the project owner
    const isOwner = await isProjectOwner(projectId, currentUserId);
    
    if (!isOwner) {
      return NextResponse.json(
        { error: 'Forbidden: Only project owners can update user roles' },
        { status: 403 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    const { role } = body;
    
    // Validate required fields
    if (!role) {
      return NextResponse.json(
        { error: 'Bad request: Missing required fields' },
        { status: 400 }
      );
    }
    
    // Validate role
    const validRoles = ['owner', 'editor', 'viewer'];
    if (!validRoles.includes(role)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid role' },
        { status: 400 }
      );
    }
    
    // Check if user has a role in this project
    const existingRole = await UserProjectRole.findOne({
      projectId,
      userId: targetUserId
    });
    
    if (!existingRole) {
      return NextResponse.json(
        { error: 'Not found: User does not have a role in this project' },
        { status: 404 }
      );
    }
    
    // Prevent changing the role of the user if they are the only owner
    if (existingRole.role === 'owner' && role !== 'owner') {
      // Count how many owners the project has
      const ownersCount = await UserProjectRole.countDocuments({
        projectId,
        role: 'owner'
      });
      
      if (ownersCount <= 1) {
        return NextResponse.json(
          { error: 'Conflict: Cannot change the role of the only owner' },
          { status: 409 }
        );
      }
    }
    
    // Update user role
    const updatedRole = await UserProjectRole.findOneAndUpdate(
      {
        projectId,
        userId: targetUserId
      },
      { role },
      { new: true }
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

// Remove a user from a project
export async function DELETE(
  req: NextRequest,
  { params }: { params: { projectId: string; userId: string } }
) {
  try {
    const { userId: currentUserId } = auth();
    const { projectId, userId: targetUserId } = params;
    
    // Check if user is authenticated
    if (!currentUserId) {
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
    
    // Check if user is the project owner
    const isOwner = await isProjectOwner(projectId, currentUserId);
    
    if (!isOwner) {
      return NextResponse.json(
        { error: 'Forbidden: Only project owners can remove users from a project' },
        { status: 403 }
      );
    }
    
    // Check if user has a role in this project
    const existingRole = await UserProjectRole.findOne({
      projectId,
      userId: targetUserId
    });
    
    if (!existingRole) {
      return NextResponse.json(
        { error: 'Not found: User does not have a role in this project' },
        { status: 404 }
      );
    }
    
    // Prevent removing the user if they are the only owner
    if (existingRole.role === 'owner') {
      // Count how many owners the project has
      const ownersCount = await UserProjectRole.countDocuments({
        projectId,
        role: 'owner'
      });
      
      if (ownersCount <= 1) {
        return NextResponse.json(
          { error: 'Conflict: Cannot remove the only owner of a project' },
          { status: 409 }
        );
      }
    }
    
    // Remove user from project
    await UserProjectRole.findOneAndDelete({
      projectId,
      userId: targetUserId
    });
    
    return NextResponse.json(
      { message: 'User removed from project successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error removing user from project:', error);
    return NextResponse.json(
      { error: 'Failed to remove user from project' },
      { status: 500 }
    );
  }
}