"use client";
// Cliente de login para componentes do navegador.
import { createAuthClient } from "better-auth/react";
import { magicLinkClient } from "better-auth/client/plugins";

export const authCliente = createAuthClient({ plugins: [magicLinkClient()] });
