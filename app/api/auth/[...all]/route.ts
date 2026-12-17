import { toNextJsHandler } from "better-auth/next-js";
import { obterAuth } from "@/lib/servidor";

// O objeto de auth depende dos bindings da requisição, então é criado a cada chamada.
export async function GET(request: Request) {
  return toNextJsHandler(obterAuth()).GET(request);
}

export async function POST(request: Request) {
  return toNextJsHandler(obterAuth()).POST(request);
}
