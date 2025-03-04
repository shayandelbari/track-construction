import { ISpecComment } from '@/types/api-types';

interface CommentsApi {
  getComments(specId: string, token?: string): Promise<ISpecComment[]>;
  addComment(specId: string, content: string, token?: string): Promise<ISpecComment>;
  updateComment(specId: string, commentId: string, content: string, token?: string): Promise<ISpecComment>;
  deleteComment(specId: string, commentId: string, token?: string): Promise<any>;
}

export const commentsApi: CommentsApi = {
  getComments: async (specId: string, token?: string) => {
    const response = await fetch(
      `/api/projects/specs/comments?specId=${specId}`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data.comments;
  },

  addComment: async (specId: string, content: string, token?: string) => {
    const response = await fetch(
      `/api/projects/specs/comments?specId=${specId}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ content })
      }
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data.comment;
  },

  updateComment: async (specId: string, commentId: string, content: string, token?: string) => {
    const response = await fetch(
      `/api/projects/specs/comments?specId=${specId}&commentId=${commentId}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ content })
      }
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data.comment;
  },

  deleteComment: async (specId: string, commentId: string, token?: string) => {
    const response = await fetch(
      `/api/projects/specs/comments?specId=${specId}&commentId=${commentId}`,
      {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }
}; 