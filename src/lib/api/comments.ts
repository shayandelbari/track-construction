import { ApiClient } from "./client";
import { ISpecComment } from "@/types/api-types";

class CommentsApi extends ApiClient {
  async getAll(specId: string, token?: string): Promise<ISpecComment[]> {
    return this.request<{ comments: ISpecComment[] }>({
      method: "GET",
      url: "/api/projects/specs/comments",
      params: { specId },
      headers: this.getHeaders(token),
      errorMessage: "Failed to fetch comments",
    }).then((data) => data.comments);
  }

  async create(
    specId: string,
    content: string,
    token?: string
  ): Promise<ISpecComment> {
    return this.request<{ comment: ISpecComment }>({
      method: "POST",
      url: "/api/projects/specs/comments",
      params: { specId },
      data: { content },
      headers: this.getHeaders(token),
      errorMessage: "Failed to add comment",
    }).then((data) => data.comment);
  }

  async delete(
    specId: string,
    commentId: string,
    token?: string
  ): Promise<void> {
    return this.request({
      method: "DELETE",
      url: "/api/projects/specs/comments",
      params: { specId, commentId },
      headers: this.getHeaders(token),
      errorMessage: "Failed to delete comment",
    });
  }

  async update(
    specId: string,
    commentId: string,
    content: string,
    token?: string
  ): Promise<ISpecComment> {
    return this.request<{ comment: ISpecComment }>({
      method: "PUT",
      url: "/api/projects/specs/comments",
      params: { specId, commentId },
      data: { content },
      headers: this.getHeaders(token),
      errorMessage: "Failed to update comment",
    }).then((data) => data.comment);
  }
}

export const commentsApi = new CommentsApi();
