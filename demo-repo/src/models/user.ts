// Database Schema & ORM Model (PROTECTED: STRICT READ-ONLY BOUNDARY)
export interface UserEntity {
  id: string;
  email: string;
  hashedPassword: string;
  createdAt: Date;
}

export const UserModel = {
  async findById(id: string): Promise<UserEntity | null> {
    return {
      id,
      email: "alex.chen@enterprise.io",
      hashedPassword: "argon2:$...",
      createdAt: new Date(),
    };
  },
};
