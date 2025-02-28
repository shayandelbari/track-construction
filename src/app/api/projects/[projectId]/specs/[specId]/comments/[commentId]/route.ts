import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import dbConnect from '@/lib/db';
import { SpecComment, ProjectSpec } from '@/lib/models';
import { 
  hasPermission, 
  Permission, 
  getPermissionError,
  ProjectRole,
  getUserProjectRole,
  isProjectOwner
} from '@/lib/permissions';
import { isValidObjectId } from 'mongoose';

// Delete a comment
export async function DELETE(
  req: NextRequest,
  { params }: { params: { projectId: string; specId: string; commentId: string } }
) {
  try {
    const { userId } = auth();
    const { projectId, specId, commentId } = params;
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }
    
    // Validate IDs
    if (!isValidObjectId(projectId) || !isValidObjectId(specId) || !isValidObjectId(commentId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid ID' },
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
    
    // Check if spec exists and belongs to the project
    const spec = await ProjectSpec.findOne({
      _id: specId,
      projectId
    });
    
    if (!spec) {
      return NextResponse.json(
        { error: 'Not found: Spec does not exist' },
        { status: 404 }
      );
    }
    
    // Get the comment
    const comment = await SpecComment.findById(commentId);
    
    if (!comment) {
      return NextResponse.json(
        { error: 'Not found: Comment does not exist' },
        { status: 404 }
      );
    }
    
    // Check if user has permission to delete this comment
    // Users can delete their own comments OR if they are project owners/editors they can delete any comment
    const isCommentAuthor = comment.userId === userId;
    const isOwner = await isProjectOwner(projectId, userId);
    const userRole = await getUserProjectRole(projectId, userId);
    const isEditor = userRole === ProjectRole.EDITOR;
    
    if (!isCommentAuthor && !isOwner && !isEditor) {
      return NextResponse.json(
        { error: getPermissionError(Permission.DELETE_COMMENT) },
        { status: 403 }
      );
    }
    
    // Delete the comment
    await SpecComment.findByIdAndDelete(commentId);
    
    return NextResponse.json(
      { message: 'Comment deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting comment:', error);
    return NextResponse.json(
      { error: 'Failed to delete comment' },
      { status: 500 }
    );
  }
}