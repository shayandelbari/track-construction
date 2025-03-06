// Types for API responses without mongoose dependencies

export interface IProject {
  _id: string;
  name: string;
  summary: string;
  creatorId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserProjectRole {
  _id: string;
  projectId: string;
  userId: string;
  role: string;
}

export interface IProjectSpec {
  _id: string;
  projectId: string;
  name: string;
  tag: string;
  location: string;
  status: string;
  dueDate?: Date;
  description?: string;
  insights: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISpecComment {
  _id: string;
  specId: string;
  userId: string;
  content: string;
  createdAt: Date;
}

export interface IProjectFile {
  _id: string;
  projectId: string;
  specId?: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  fileUrl: string;
  uploadedBy: string;
  uploadedAt: Date;
} 