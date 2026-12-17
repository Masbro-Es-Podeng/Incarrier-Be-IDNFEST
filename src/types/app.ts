export type UserRole = "user" | "editor" | "admin";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  sessionId: string;
};

export type AppEnv = {
  Variables: {
    requestId: string;
    authUser: AuthUser;
  };
};
