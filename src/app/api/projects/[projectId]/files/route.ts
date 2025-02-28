import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import dbConnect from '@/lib/db';
import { ProjectFile, ProjectSpec } from '@/lib/models';
import { hasProjectAccess, hasProjectRole } from '@/lib/permissions';
import { isValidObjectId } from 'mongoose';

// Get all files for a project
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
    
    // Check if user has access to the project
    const hasAccess = await hasProjectAccess(projectId, userId);
    
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have access to this project' },
        { status: 403 }
      );
    }
    
    // Get optional specId query parameter
    const url = new URL(req.url);
    const specId = url.searchParams.get('specId');
    
    // Create query object
    const query: any = { projectId };
    
    // If specId is provided, validate and add to query
    if (specId) {
      if (!isValidObjectId(specId)) {
        return NextResponse.json(
          { error: 'Bad request: Invalid spec ID' },
          { status: 400 }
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
      
      query.specId = specId;
    }
    
    // Get all files for the project (and spec if provided)
    const files = await ProjectFile.find(query).sort({ uploadedAt: -1 });
    
    return NextResponse.json({ files }, { status: 200 });
  } catch (error) {
    console.error('Error fetching project files:', error);
    return NextResponse.json(
      { error: 'Failed to fetch project files' },
      { status: 500 }
    );
  }
}

// Upload a file to a project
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
    
    // Check if user has edit access to the project (owner or editor)
    const canEdit = await hasProjectRole(projectId, userId, 'editor') || 
                    await hasProjectRole(projectId, userId, 'owner');
    
    if (!canEdit) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to upload files' },
        { status: 403 }
      );
    }
    
    // Parse request body
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const specId = formData.get('specId') as string;
    
    // Validate file
    if (!file) {
      return NextResponse.json(
        { error: 'Bad request: File is required' },
        { status: 400 }
      );
    }
    
    // If specId is provided, validate it
    if (specId) {
      if (!isValidObjectId(specId)) {
        return NextResponse.json(
          { error: 'Bad request: Invalid spec ID' },
          { status: 400 }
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
    }
    
    // Process file
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // In a real implementation, you would upload the file to a storage service like S3
    // For this example, we'll just create a record without actually storing the file
    const fileUrl = `https://example.com/files/${Date.now()}-${file.name}`;
    
    // Create file record
    const fileRecord = await ProjectFile.create({
      projectId,
      specId: specId || undefined,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      fileUrl,
      uploadedBy: userId,
      uploadedAt: new Date()
    });
    
    return NextResponse.json({ file: fileRecord }, { status: 201 });
  } catch (error) {
    console.error('Error uploading file:', error);
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    );
  }
}