import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "./app-error";

export function handleApiError(error: unknown) {
  console.error("API Error:", error);

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        success: false,
        message: "Validation failed.",
        errors: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  if (error instanceof AppError) {
    return NextResponse.json(
      {
        success: false,
        message: error.message,
        code: error.code,
      },
      { status: error.statusCode },
    );
  }

  return NextResponse.json(
    {
      success: false,
      message: "An unexpected error occurred.",
      code: "INTERNAL_SERVER_ERROR",
    },
    { status: 500 },
  );
}

export function apiSuccess<T>(
  message: string,
  data?: T,
  status = 200,
) {
  return NextResponse.json(
    {
      success: true,
      message,
      ...(data !== undefined && { data }),
    },
    { status },
  );
}