import { NextResponse } from "next/server";

import { StoreError } from "./store";

export function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleRouteError(error: unknown) {
  if (error instanceof StoreError) {
    return errorResponse(error.message, error.status);
  }
  console.error("[api]", error);
  return errorResponse("Something went wrong. Please try again.", 500);
}

function asJsonObject(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new StoreError("Expected a JSON object.");
  }
  return body as Record<string, unknown>;
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    return asJsonObject(await request.json());
  } catch (error) {
    if (error instanceof StoreError) {
      throw error;
    }
    throw new StoreError("The request body is not valid JSON.");
  }
}

export async function readOptionalJson(
  request: Request,
): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (!text.trim()) {
    return {};
  }
  try {
    return asJsonObject(JSON.parse(text));
  } catch (error) {
    if (error instanceof StoreError) {
      throw error;
    }
    throw new StoreError("The request body is not valid JSON.");
  }
}
