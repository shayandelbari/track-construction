import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/lib/db";
import { ProjectFile } from "@/lib/models";
import {
  Permission,
  getPermissionError,
  getAllProjectPermissions,
} from "@/lib/permissions";
import { isValidObjectId } from "mongoose";
import { put, del } from "@vercel/blob";
import { Readable } from "stream";
import busboy from "busboy";

// Allowed file types and their mime types
const ALLOWED_FILE_TYPES = {
  // Images
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  // Documents
  "application/pdf": ".pdf",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    ".docx",
  "application/vnd.ms-excel": ".xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
  // Text
  "text/plain": ".txt",
  "text/csv": ".csv",
  "text/markdown": ".md",
  // Archives
  "application/zip": ".zip",
  "application/x-rar-compressed": ".rar",
  "application/x-7z-compressed": ".7z",
};

const MAX_FILE_SIZE = 4.5 * 1024 * 1024; // 4.5MB (Vercel Blob server upload limit)

// Configure for App Router
export const dynamic = "force-dynamic";

// Configure the route segment config
export const config = {
  api: {
    bodyParser: false,
    responseLimit: "4.5mb",
  },
};

// Get all files for a project or a specific file
export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");
    const fileId = searchParams.get("fileId");

    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized: Authentication required" },
        { status: 401 }
      );
    }

    // Validate projectId is provided
    if (!projectId) {
      return NextResponse.json(
        { error: "Bad request: Project ID is required" },
        { status: 400 }
      );
    }

    // Validate project ID format
    if (!isValidObjectId(projectId)) {
      return NextResponse.json(
        { error: "Bad request: Invalid project ID" },
        { status: 400 }
      );
    }

    // Connect to database
    await dbConnect();

    // Get all permissions at once
    const { permissions, role, hasAccess } = await getAllProjectPermissions(
      projectId,
      userId
    );

    if (!hasAccess || !permissions.view_project) {
      return NextResponse.json(
        { error: getPermissionError(Permission.VIEW_PROJECT) },
        { status: 403 }
      );
    }

    // If fileId is provided, get specific file
    if (fileId) {
      if (!isValidObjectId(fileId)) {
        return NextResponse.json(
          { error: "Bad request: Invalid file ID" },
          { status: 400 }
        );
      }

      const file = await ProjectFile.findOne({ _id: fileId, projectId });

      if (!file) {
        return NextResponse.json(
          { error: "Not found: File does not exist" },
          { status: 404 }
        );
      }

      return NextResponse.json({ file }, { status: 200 });
    }

    // Get all files for the project
    const files = await ProjectFile.find({ projectId }).sort({ updatedAt: -1 });

    return NextResponse.json(
      {
        files,
        role,
        permissions: {
          canUpload: permissions.upload_file,
          canDelete: permissions.delete_file,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching project files:", error);
    return NextResponse.json(
      { error: "Failed to fetch project files" },
      { status: 500 }
    );
  }
}

// Upload a new file
export async function POST(req: NextRequest): Promise<void | Response> {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");
    let specId = searchParams.get("specId");

    // Validate request
    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized: Authentication required" },
        { status: 401 }
      );
    }
    if (!projectId) {
      return NextResponse.json(
        { error: "Bad request: Project ID is required" },
        { status: 400 }
      );
    }
    if (!isValidObjectId(projectId) || (specId && !isValidObjectId(specId))) {
      return NextResponse.json(
        { error: "Bad request: Invalid ID format" },
        { status: 400 }
      );
    }

    // Connect to database and check permissions
    await dbConnect();
    const { permissions } = await getAllProjectPermissions(projectId, userId);

    if (!permissions.upload_file) {
      return NextResponse.json(
        { error: getPermissionError(Permission.UPLOAD_FILE) },
        { status: 403 }
      );
    }

    return new Promise((resolve) => {
      const bb = busboy({
        headers: { "content-type": req.headers.get("content-type") ?? "" },
        limits: { files: 1, fileSize: MAX_FILE_SIZE },
      });

      let fileData: Buffer | null = null;
      let fileName: string | null = null;
      let fileType: string | null = null;
      let fileSize = 0;

      bb.on("file", (_, file, info) => {
        const chunks: Buffer[] = [];
        fileName = info.filename;
        fileType = info.mimeType;

        file.on("data", (data) => {
          chunks.push(data);
          fileSize += data.length;
          if (fileSize > MAX_FILE_SIZE) {
            file.destroy();
            resolve(
              NextResponse.json(
                { error: "File size exceeds 4.5MB limit" },
                { status: 400 }
              )
            );
          }
        });

        file.on("end", () => (fileData = Buffer.concat(chunks)));
      });

      bb.on("field", (name, val) => {
        if (name === "specId") specId = val;
      });

      bb.on("finish", async () => {
        try {
          // Validate file data
          if (!fileData || !fileName || !fileType) {
            return resolve(
              NextResponse.json(
                { error: "No valid file provided" },
                { status: 400 }
              )
            );
          }
          if (
            !ALLOWED_FILE_TYPES[fileType as keyof typeof ALLOWED_FILE_TYPES]
          ) {
            return resolve(
              NextResponse.json(
                { error: "Unsupported file type" },
                { status: 400 }
              )
            );
          }

          // Generate unique filename with proper path structure
          const fileExtension =
            ALLOWED_FILE_TYPES[fileType as keyof typeof ALLOWED_FILE_TYPES];
          const uniqueFilename = `${projectId}${
            specId ? `/${specId}` : ""
          }/${Date.now()}-${Math.random()
            .toString(36)
            .substring(2)}${fileExtension}`;

          // Upload to Vercel Blob
          const blob = await put(uniqueFilename, fileData, {
            access: "public",
            contentType: fileType,
          });

          // Create database record
          const fileRecord = await ProjectFile.create({
            projectId,
            specId,
            fileName,
            fileSize,
            fileType,
            fileUrl: blob.url,
            uploadedBy: userId,
            uploadedAt: new Date(),
          });

          resolve(NextResponse.json({ file: fileRecord }, { status: 201 }));
        } catch (error) {
          console.error("Error processing file:", error);
          resolve(
            NextResponse.json(
              { error: "Failed to process file" },
              { status: 500 }
            )
          );
        }
      });

      bb.on("error", (error) => {
        console.error("Error parsing form data:", error);
        resolve(
          NextResponse.json(
            { error: "Failed to parse form data" },
            { status: 500 }
          )
        );
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      Readable.from(req.body as any).pipe(bb);
    });
  } catch (error) {
    console.error("Error uploading file:", error);
    return NextResponse.json(
      { error: "Failed to upload file" },
      { status: 500 }
    );
  }
}

// Delete a file
export async function DELETE(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");
    const fileId = searchParams.get("fileId");

    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized: Authentication required" },
        { status: 401 }
      );
    }

    // Validate required parameters
    if (!projectId || !fileId) {
      return NextResponse.json(
        { error: "Bad request: Project ID and File ID are required" },
        { status: 400 }
      );
    }

    // Validate ID formats
    if (!isValidObjectId(projectId) || !isValidObjectId(fileId)) {
      return NextResponse.json(
        { error: "Bad request: Invalid ID format" },
        { status: 400 }
      );
    }

    // Connect to database
    await dbConnect();

    // Find the file first to check ownership
    const file = await ProjectFile.findOne({ _id: fileId, projectId });

    if (!file) {
      return NextResponse.json(
        { error: "Not found: File does not exist" },
        { status: 404 }
      );
    }

    // Get all permissions at once
    const { permissions } = await getAllProjectPermissions(projectId, userId);

    // Check if user has DELETE_FILE permission or is the file owner
    const canDelete = permissions.delete_file || file.uploadedBy === userId;

    if (!canDelete) {
      return NextResponse.json(
        { error: getPermissionError(Permission.DELETE_FILE) },
        { status: 403 }
      );
    }

    // Delete file from Vercel Blob
    await del(file.fileUrl);

    // Delete file record from database
    await file.deleteOne();

    return NextResponse.json(
      { message: "File deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting file:", error);
    return NextResponse.json(
      { error: "Failed to delete file" },
      { status: 500 }
    );
  }
}
