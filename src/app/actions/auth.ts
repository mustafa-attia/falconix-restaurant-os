"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { loginSchema, registerSchema, resetPasswordSchema, resetRequestSchema } from "@/lib/validations/auth";
import { loginUser, logoutUser, registerRestaurant, requestPasswordReset, resetPassword } from "@/modules/auth/service";
import { errorResponse } from "@/lib/errors";

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

export async function loginAction(formData: FormData) {
  try {
    const parsed = loginSchema.parse({
      email: formData.get("email"),
      password: formData.get("password"),
    });
    const user = await loginUser(parsed, await clientIp());
    if (user.isSuperAdmin) redirect("/super-admin");
    redirect("/dashboard");
  } catch (error) {
    if (typeof error === "object" && error && "digest" in error) throw error;
    return errorResponse(error);
  }
}

export async function registerAction(formData: FormData) {
  try {
    const parsed = registerSchema.parse({
      restaurantName: formData.get("restaurantName"),
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      phone: formData.get("phone") || undefined,
      language: formData.get("language") || "AR",
    });
    await registerRestaurant(parsed, await clientIp());
    redirect("/dashboard");
  } catch (error) {
    if (typeof error === "object" && error && "digest" in error) throw error;
    return errorResponse(error);
  }
}

export async function logoutAction() {
  await logoutUser();
  redirect("/login");
}

export async function requestResetAction(formData: FormData) {
  try {
    const parsed = resetRequestSchema.parse({ email: formData.get("email") });
    return { ok: true, ...(await requestPasswordReset(parsed.email, await clientIp())) };
  } catch (error) {
    return errorResponse(error);
  }
}

export async function resetPasswordAction(formData: FormData) {
  try {
    const parsed = resetPasswordSchema.parse({
      token: formData.get("token"),
      password: formData.get("password"),
    });
    await resetPassword(parsed.token, parsed.password);
    redirect("/login");
  } catch (error) {
    if (typeof error === "object" && error && "digest" in error) throw error;
    return errorResponse(error);
  }
}
