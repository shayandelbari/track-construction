import mongoose from 'mongoose';

// Project Schema
export interface IProject {
  name: string;
  summary: string;
  creatorId: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new mongoose.Schema<IProject>({
  name: { type: String, required: true },
  summary: { type: String, required: true },
  creatorId: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// UserProjectRole Schema
export interface IUserProjectRole {
  projectId: mongoose.Types.ObjectId;
  userId: string;
  role: string;
}

const UserProjectRoleSchema = new mongoose.Schema<IUserProjectRole>({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  userId: { type: String, required: true },
  role: { type: String, required: true }
});

// ProjectSpec Schema
export interface IProjectSpec {
  projectId: mongoose.Types.ObjectId;
  name: string;
  tag: string;
  location: string;
  status: string;
  dueDate: Date;
  description: string;
  insights: string;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSpecSchema = new mongoose.Schema<IProjectSpec>({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  name: { type: String, required: true },
  tag: { type: String, required: true },
  location: { type: String, required: true },
  status: { type: String, required: true },
  dueDate: { type: Date, required: false },
  description: { type: String, required: false },
  insights: { type: String, required: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// SpecComment Schema
export interface ISpecComment {
  specId: mongoose.Types.ObjectId;
  userId: string;
  content: string;
  createdAt: Date;
}

const SpecCommentSchema = new mongoose.Schema<ISpecComment>({
  specId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProjectSpec', required: true },
  userId: { type: String, required: true },
  content: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

// ProjectFile Schema
export interface IProjectFile {
  projectId: mongoose.Types.ObjectId;
  specId?: mongoose.Types.ObjectId;
  fileName: string;
  fileSize: number;
  fileType: string;
  fileUrl: string;
  uploadedBy: string;
  uploadedAt: Date;
}

const ProjectFileSchema = new mongoose.Schema<IProjectFile>({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  specId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProjectSpec', required: false },
  fileName: { type: String, required: true },
  fileSize: { type: Number, required: true },
  fileType: { type: String, required: true },
  fileUrl: { type: String, required: true },
  uploadedBy: { type: String, required: true },
  uploadedAt: { type: Date, default: Date.now }
});

// Models
export const Project = mongoose.models.Project || mongoose.model<IProject>('Project', ProjectSchema);
export const UserProjectRole = mongoose.models.UserProjectRole || mongoose.model<IUserProjectRole>('UserProjectRole', UserProjectRoleSchema);
export const ProjectSpec = mongoose.models.ProjectSpec || mongoose.model<IProjectSpec>('ProjectSpec', ProjectSpecSchema);
export const SpecComment = mongoose.models.SpecComment || mongoose.model<ISpecComment>('SpecComment', SpecCommentSchema);
export const ProjectFile = mongoose.models.ProjectFile || mongoose.model<IProjectFile>('ProjectFile', ProjectFileSchema);