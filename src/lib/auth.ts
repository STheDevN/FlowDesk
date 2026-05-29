"use server";

import { createClient } from "@/utils/supabase/server";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

// Get Current User
export async function getCurrentUser() {
  const supabase = await createClient();
  
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    return null;
  }

  try {
    const prismaUser = await prisma.user.findUnique({
      where: { id: user.id },
    });
    return prismaUser;
  } catch (err) {
    console.error("Failed to fetch user from DB:", err);
    return null;
  }
}

// Signup Server Action
export async function signupAction(prevState: unknown, formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Email and password are required" };
  }

  const supabase = await createClient();
  
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        name: name || email.split("@")[0],
      }
    }
  });

  if (error) {
    console.error("Signup error:", error.message);
    return { error: error.message };
  }

  if (data.user) {
    try {
      await prisma.user.create({
        data: {
          id: data.user.id,
          email: data.user.email!,
          name: name || data.user.email!.split("@")[0],
        },
      });
    } catch (dbError) {
      console.error("Error creating Prisma user:", dbError);
      // Depending on setup, you might want to rollback or handle this gracefully.
    }
  }

  redirect("/dashboard");
}

// Login Server Action
export async function loginAction(prevState: unknown, formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Email and password are required" };
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    console.error("Login error:", error.message);
    return { error: "Invalid email or password" };
  }

  redirect("/dashboard");
}

// Logout Server Action
export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
