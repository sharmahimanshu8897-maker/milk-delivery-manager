import { NextResponse } from "next/server";

export function jsonError(
  message: string,
  status = 400,
  details?: unknown,
): NextResponse {
  return NextResponse.json(
    { error: message, details },
    {
      status,
    },
  );
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}
