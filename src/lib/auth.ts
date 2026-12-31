"use server";

import crypto from "crypto";
import { cache } from "react";
import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import type { WorkspaceRole } from "@prisma/client";
import { z } from "zod";
import { auth, signIn, signOut } from "@/lib/auth-options";
import { prisma } from "@/lib/prisma";

const signupSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters long").max(128),
});

const ROLE_WEIGHT: Record<WorkspaceRole, number> = {
  VIEWER: 0,
  MEMBER: 1,
  ADMIN: 2,
  OWNER: 3,
};

function generateWorkspaceSlug(email: string): string {
  const prefix = email
    .split("@")[0]
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${prefix || "workspace"}-${suffix}`;
}

// Deduplicate auth & workspace lookups across layout.tsx and page.tsx in the same request
const cachedGetCurrentUser = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    return user;
  } catch (err) {
    console.error("Failed to fetch current user:", err);
    return null;
  }
});

export async function getCurrentUser() {
  return cachedGetCurrentUser();
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized: Please sign in.");
  }
  return user;
}

/**
 * Ensures the user belongs to at least one workspace (creates a personal OWNER workspace if none exists).
 */
const cachedGetActiveWorkspace = cache(async (userId: string) => {
  const existing = await prisma.workspaceMember.findFirst({
    where: { userId },
    include: { workspace: true },
    orderBy: { createdAt: "asc" },
  });

  if (existing) {
    return { workspace: existing.workspace, role: existing.role };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true },
  });
  if (!user) throw new Error("User not found");

  const workspaceName = user.name ? `${user.name}'s Workspace` : "Personal Workspace";
  const slug = generateWorkspaceSlug(user.email);

  const created = await prisma.workspace.create({
    data: {
      name: workspaceName,
      slug,
      members: {
        create: {
          userId,
          role: "OWNER",
        },
      },
    },
  });

  return { workspace: created, role: "OWNER" as WorkspaceRole };
});

export async function getActiveWorkspace(userId: string) {
  return cachedGetActiveWorkspace(userId);
}

/**
 * Enforces authentication + workspace membership + minimum role.
 */
export async function requireWorkspace(minRole: WorkspaceRole = "MEMBER") {
  const user = await requireUser();
  const { workspace, role } = await getActiveWorkspace(user.id);

  if (ROLE_WEIGHT[role] < ROLE_WEIGHT[minRole]) {
    throw new Error("Forbidden: You do not have permission to perform this action.");
  }

  return { user, workspace, role };
}

export async function signupAction(_prevState: unknown, formData: FormData) {
  const rawName = (formData.get("name") as string) || undefined;
  const rawEmail = (formData.get("email") as string) || "";
  const rawPassword = (formData.get("password") as string) || "";

  const parsed = signupSchema.safeParse({
    name: rawName?.trim() || undefined,
    email: rawEmail,
    password: rawPassword,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid input" };
  }

  const email = parsed.data.email.toLowerCase();
  const name = parsed.data.name || email.split("@")[0];

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "An account with this email already exists." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
      },
    });
    await getActiveWorkspace(user.id);
  } catch (dbError) {
    console.error("Error creating user account:", dbError);
    return { error: "Could not create account. Please try again." };
  }

  try {
    await signIn("credentials", {
      email,
      password: parsed.data.password,
      redirectTo: "/dashboard",
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return { error: "Account created, please sign in." };
    }
    throw err; // Re-throw Next.js redirect
  }
}

export async function loginAction(_prevState: unknown, formData: FormData) {
  const email = ((formData.get("email") as string) || "").trim().toLowerCase();
  const password = (formData.get("password") as string) || "";

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: "/dashboard",
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return { error: "Invalid email or password." };
    }
    throw err; // Re-throw Next.js redirect
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}
