import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";
import { accessNotConfigured } from "./security/access-gate";

// Defense in depth for framework-managed requests; hosting must deny direct origin access.
const accessMiddleware = createMiddleware().server(async () => accessNotConfigured());
const csrfMiddleware = createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" });
export const startInstance = createStart(() => ({ requestMiddleware: [accessMiddleware, csrfMiddleware] }));
