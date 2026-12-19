import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/errors";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function jsonError(error: unknown) {
  const payload = errorResponse(error);
  return NextResponse.json(payload, { status: payload.status });
}
