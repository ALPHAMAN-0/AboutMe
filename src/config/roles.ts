// The cast's roles, shared by the content schema (cursors.json) and the director.
export const ROLES = ['planner', 'architect', 'designer', 'writer', 'reviewer'] as const;
export type Role = (typeof ROLES)[number];
