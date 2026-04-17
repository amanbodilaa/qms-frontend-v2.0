export const OPTION_LABELS: Record<string, string> = {
  A: "A",
  B: "B",
  C: "C",
  D: "D",
};

export const ROLE_COLORS: Record<string, string> = {
  STUDENT: "bg-primary text-primary-foreground",
  TEACHER: "bg-secondary text-secondary-foreground",
  ADMIN: "bg-accent text-accent-foreground",
};

export const ROLE_ROUTES: Record<string, string> = {
  STUDENT: "/student",
  TEACHER: "/teacher",
  ADMIN: "/admin",
};

export const STATUS_COLORS: Record<string, string> = {
  IN_PROGRESS: "bg-warning text-warning-foreground",
  ATTEMPTED: "bg-success text-success-foreground",
};
