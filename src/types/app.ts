export type AuthUser = {
  sub: string;
  email?: string;
  roles?: string[];
};

export type AppEnv = {
  Variables: {
    requestId: string;
    authUser: AuthUser;
  };
};
