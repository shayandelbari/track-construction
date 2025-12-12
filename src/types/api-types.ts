// Types for API responses without mongoose dependencies

export interface UserData {
  id: string;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string;
  fullName: string;
}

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
  fileName: string;
  fileType: string;
  fileSize: number;
  fileUrl: string;
  uploadedBy: string;
  uploadedAt: string;
  projectId: string;
  specId?: string;
}

export type DiscussionItem = {
  type: 'comment' | 'file';
  _id: string;
  createdAt: string | Date;
  content?: string;
  userId?: string;
  user?: UserData;
  file?: IProjectFile;
}; 