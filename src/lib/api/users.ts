import { UserData } from "@/app/api/users/route";

export const usersApi = {
  async getUsers(userIds: string[]): Promise<UserData[]> {
    const response = await fetch(`/api/users?userIds=${userIds.join(",")}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data.users;
  },

  async getUser(userId: string): Promise<UserData> {
    const users = await this.getUsers([userId]);
    return users[0];
  },
};
