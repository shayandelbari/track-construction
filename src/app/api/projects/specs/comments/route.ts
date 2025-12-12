import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import dbConnect from '@/lib/db';
import { SpecComment, ProjectSpec } from '@/lib/models';
import { 
  Permission, 
  getPermissionError,
  getAllProjectPermissions
} from '@/lib/permissions';
import { isValidObjectId } from 'mongoose';

// Get all comments for a spec or a specific comment
export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const specId = searchParams.get('specId');
    const commentId = searchParams.get('commentId');
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Validate required IDs
    if (!specId) {
      return NextResponse.json(
        { error: 'Bad request: Spec ID is required' },
        { status: 400 }
      );
    }

    // Validate ID formats
    if (!isValidObjectId(specId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid ID format' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Get the spec to check project permissions
    const spec = await ProjectSpec.findById(specId);
    if (!spec) {
      return NextResponse.json(
        { error: 'Not found: Spec does not exist' },
        { status: 404 }
      );
    }
    
    // Get all permissions at once
    const { permissions, hasAccess } = await getAllProjectPermissions(spec.projectId.toString(), userId);
    
    if (!hasAccess || !permissions.view_project) {
      return NextResponse.json(
        { error: getPermissionError(Permission.VIEW_PROJECT) },
        { status: 403 }
      );
    }

    // If commentId is provided, get specific comment
    if (commentId) {
      if (!isValidObjectId(commentId)) {
        return NextResponse.json(
          { error: 'Bad request: Invalid comment ID' },
          { status: 400 }
        );
      }

      const comment = await SpecComment.findOne({ 
        _id: commentId,
        specId
      });
      
      if (!comment) {
        return NextResponse.json(
          { error: 'Not found: Comment does not exist' },
          { status: 404 }
        );
      }

      return NextResponse.json({ comment }, { status: 200 });
    }
    
    // Get all comments for the spec
    const comments = await SpecComment.find({ 
      specId
    }).sort({ createdAt: -1 });
    
    return NextResponse.json({ 
      comments,
      permissions: {
        canComment: permissions.add_comment,
        canDelete: permissions.delete_comment
      }
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching comments:', error);
    return NextResponse.json(
      { error: 'Failed to fetch comments' },
      { status: 500 }
    );
  }
}

// Add a new comment
export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const specId = searchParams.get('specId');
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Validate required IDs
    if (!specId) {
      return NextResponse.json(
        { error: 'Bad request: Spec ID is required' },
        { status: 400 }
      );
    }

    // Validate ID formats
    if (!isValidObjectId(specId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid ID format' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Get the spec to check project permissions
    const spec = await ProjectSpec.findById(specId);
    if (!spec) {
      return NextResponse.json(
        { error: 'Not found: Spec does not exist' },
        { status: 404 }
      );
    }
    
    // Get all permissions at once
    const { permissions } = await getAllProjectPermissions(spec.projectId.toString(), userId);
    
    if (!permissions.add_comment) {
      return NextResponse.json(
        { error: getPermissionError(Permission.ADD_COMMENT) },
        { status: 403 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    const { content } = body;
    
    // Validate content
    if (!content) {
      return NextResponse.json(
        { error: 'Bad request: Comment content is required' },
        { status: 400 }
      );
    }
    
    // Create comment
    const comment = await SpecComment.create({
      specId,
      content,
      userId: userId,
      createdAt: new Date()
    });
    
    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    console.error('Error creating comment:', error);
    return NextResponse.json(
      { error: 'Failed to create comment' },
      { status: 500 }
    );
  }
}

// Delete a comment
export async function DELETE(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const specId = searchParams.get('specId');
    const commentId = searchParams.get('commentId');
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Validate required IDs
    if (!specId || !commentId) {
      return NextResponse.json(
        { error: 'Bad request: Spec ID and Comment ID are required' },
        { status: 400 }
      );
    }

    // Validate ID formats
    if (!isValidObjectId(specId) || !isValidObjectId(commentId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid ID format' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Get the spec to check project permissions
    const spec = await ProjectSpec.findById(specId);
    if (!spec) {
      return NextResponse.json(
        { error: 'Not found: Spec does not exist' },
        { status: 404 }
      );
    }
    
    // Get the comment to check ownership
    const comment = await SpecComment.findOne({ _id: commentId, specId });
    if (!comment) {
      return NextResponse.json(
        { error: 'Not found: Comment does not exist' },
        { status: 404 }
      );
    }
    
    // Get all permissions at once
    const { permissions } = await getAllProjectPermissions(spec.projectId.toString(), userId);
    
    // Check if user has DELETE_COMMENT permission or is the comment owner
    const canDelete = permissions.delete_comment || comment.userId === userId;
    
    if (!canDelete) {
      return NextResponse.json(
        { error: getPermissionError(Permission.DELETE_COMMENT) },
        { status: 403 }
      );
    }
    
    // Delete comment
    await comment.deleteOne();
    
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

// Update a comment
export async function PUT(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const specId = searchParams.get('specId');
    const commentId = searchParams.get('commentId');
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Validate required IDs
    if (!specId || !commentId) {
      return NextResponse.json(
        { error: 'Bad request: Spec ID and Comment ID are required' },
        { status: 400 }
      );
    }

    // Validate ID formats
    if (!isValidObjectId(specId) || !isValidObjectId(commentId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid ID format' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Find the comment
    const comment = await SpecComment.findOne({ 
      _id: commentId,
      specId
    });

    if (!comment) {
      return NextResponse.json(
        { error: 'Not found: Comment does not exist' },
        { status: 404 }
      );
    }

    // Check if user is the comment author
    if (comment.userId !== userId) {
      return NextResponse.json(
        { error: 'Forbidden: You can only edit your own comments' },
        { status: 403 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    const { content } = body;
    
    // Validate content
    if (!content) {
      return NextResponse.json(
        { error: 'Bad request: Comment content is required' },
        { status: 400 }
      );
    }
    
    // Update comment
    comment.content = content;
    await comment.save();
    
    return NextResponse.json({ comment }, { status: 200 });
  } catch (error) {
    console.error('Error updating comment:', error);
    return NextResponse.json(
      { error: 'Failed to update comment' },
      { status: 500 }
    );
  }
} 