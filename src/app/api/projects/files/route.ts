import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import dbConnect from '@/lib/db';
import { ProjectFile, UserProjectRole } from '@/lib/models';
import { 
  hasPermission, 
  Permission, 
  getPermissionError,
  getUserProjectRole
} from '@/lib/permissions';
import { isValidObjectId } from 'mongoose';

// Get all files for a project or a specific file
export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const fileId = searchParams.get('fileId');
    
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

    // If fileId is provided, get specific file
    if (fileId) {
      if (!isValidObjectId(fileId)) {
        return NextResponse.json(
          { error: 'Bad request: Invalid file ID' },
          { status: 400 }
        );
      }

      const file = await ProjectFile.findOne({ _id: fileId, projectId });
      
      if (!file) {
        return NextResponse.json(
          { error: 'Not found: File does not exist' },
          { status: 404 }
        );
      }

      return NextResponse.json({ file }, { status: 200 });
    }
    
    // Get all files for the project
    const files = await ProjectFile.find({ projectId }).sort({ updatedAt: -1 });
    
    // Get user role to include in response
    const userRole = await getUserProjectRole(projectId, userId);
    
    return NextResponse.json({ 
      files,
      userRole,
      permissions: {
        canUpload: await hasPermission(projectId, userId, Permission.UPLOAD_FILE),
        canDelete: await hasPermission(projectId, userId, Permission.DELETE_FILE)
      }
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching project files:', error);
    return NextResponse.json(
      { error: 'Failed to fetch project files' },
      { status: 500 }
    );
  }
}

// Upload a new file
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
    
    // Check if user has UPLOAD_FILE permission
    const canUpload = await hasPermission(projectId, userId, Permission.UPLOAD_FILE);
    
    if (!canUpload) {
      return NextResponse.json(
        { error: getPermissionError(Permission.UPLOAD_FILE) },
        { status: 403 }
      );
    }

    // Handle file upload
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const name = formData.get('name') as string;
    const type = formData.get('type') as string;
    const size = formData.get('size') as string;
    
    // Validate required fields
    if (!file || !name || !type || !size) {
      return NextResponse.json(
        { error: 'Bad request: Missing required fields' },
        { status: 400 }
      );
    }

    // Create file record
    const fileRecord = await ProjectFile.create({
      projectId,
      name,
      type,
      size: parseInt(size),
      uploadedBy: userId,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // TODO: Handle actual file upload to storage service
    
    return NextResponse.json({ file: fileRecord }, { status: 201 });
  } catch (error) {
    console.error('Error uploading file:', error);
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    );
  }
}

// Delete a file
export async function DELETE(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const fileId = searchParams.get('fileId');
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Validate required parameters
    if (!projectId || !fileId) {
      return NextResponse.json(
        { error: 'Bad request: Project ID and File ID are required' },
        { status: 400 }
      );
    }

    // Validate ID formats
    if (!isValidObjectId(projectId) || !isValidObjectId(fileId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid ID format' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Check if user has DELETE_FILE permission
    const canDelete = await hasPermission(projectId, userId, Permission.DELETE_FILE);
    
    if (!canDelete) {
      return NextResponse.json(
        { error: getPermissionError(Permission.DELETE_FILE) },
        { status: 403 }
      );
    }
    
    // Delete file
    const deletedFile = await ProjectFile.findOneAndDelete({ 
      _id: fileId,
      projectId 
    });
    
    if (!deletedFile) {
      return NextResponse.json(
        { error: 'Not found: File does not exist' },
        { status: 404 }
      );
    }

    // TODO: Delete actual file from storage service
    
    return NextResponse.json(
      { message: 'File deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting file:', error);
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 }
    );
  }
} 