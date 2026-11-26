/** User/role admin wire types (contracts/auth.md § User and role administration). */
import type { AppRole } from "@/features/auth";

export type UserStatus = "unclaimed" | "pending_verification" | "active" | "disabled";

/** A public user profile (GET /users). */
export interface UserProfile {
  id: string;
  createdAt: string;
  updatedAt: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  jobTitle: string | null;
  phone: string | null;
  status: UserStatus;
}

export interface UpdateMeInput {
  fullName?: string;
  avatarUrl?: string | null;
  jobTitle?: string | null;
  phone?: string | null;
}

export type { AppRole };
