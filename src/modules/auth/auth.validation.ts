import { z } from "zod";

import { AUTH_CONSTANTS } from "./auth.constants";

// Email validation
const emailSchema = z
  .string()
  .trim()
  .email("Please enter a valid email address.")
  .max(254, "Email address is too long.")
  .transform((email) => email.toLowerCase());

// Login validation
export const loginSchema = z.object({
  email: emailSchema,

  password: z
    .string()
    .min(1, "Password is required.")
    .max(
      AUTH_CONSTANTS.PASSWORD.MAX_LENGTH,
      "Password is too long."
    ),

  rememberMe: z.boolean().default(false),
});

// OTP verification validation
export const verifyOtpSchema = z.object({
  email: emailSchema,

  otp: z
    .string()
    .regex(
      new RegExp(`^\\d{${AUTH_CONSTANTS.OTP.LENGTH}}$`),
      "OTP must contain exactly 6 digits."
    ),

  rememberMe: z.boolean().default(false),
});

// Resend OTP validation
export const resendOtpSchema = z.object({
  email: emailSchema,
});

// Forgot password validation
export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

// Reset password validation
export const resetPasswordSchema = z
  .object({
    token: z
      .string()
      .min(1, "Reset token is required."),

    password: z
      .string()
      .min(
        AUTH_CONSTANTS.PASSWORD.MIN_LENGTH,
        `Password must contain at least ${AUTH_CONSTANTS.PASSWORD.MIN_LENGTH} characters.`
      )
      .max(
        AUTH_CONSTANTS.PASSWORD.MAX_LENGTH,
        "Password is too long."
      ),

    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine(
    (data) => data.password === data.confirmPassword,
    {
      message: "Passwords do not match.",
      path: ["confirmPassword"],
    }
  );

// Export inferred types
export type LoginSchema = z.infer<typeof loginSchema>;
export type VerifyOtpSchema = z.infer<typeof verifyOtpSchema>;
export type ResendOtpSchema = z.infer<typeof resendOtpSchema>;
export type ForgotPasswordSchema = z.infer<
  typeof forgotPasswordSchema
>;
export type ResetPasswordSchema = z.infer<
  typeof resetPasswordSchema
>;