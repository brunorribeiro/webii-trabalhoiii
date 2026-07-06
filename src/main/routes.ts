import { Router, type RequestHandler, type Response } from "express";

import type { AuthenticatedRequest } from "../shared/http/AuthenticatedRequest.js";
import type { makeDependencies } from "./container.js";

type AppDependencies = ReturnType<typeof makeDependencies>;

/**
 * Adapts a controller that expects an already-authenticated request into an
 * Express RequestHandler. The cast is safe because these routes are only
 * mounted after `ensureAuthenticatedMiddleware` has populated `request.auth`;
 * rejected promises are forwarded to Express' error pipeline via `next`.
 */
const authenticated =
  (handler: (request: AuthenticatedRequest, response: Response) => Promise<Response>): RequestHandler =>
  (request, response, next) => {
    handler(request as AuthenticatedRequest, response).catch(next);
  };

export const createRoutes = (dependencies: AppDependencies): Router => {
  const router = Router();

  router.get("/health", (_request, response) => {
    return response.status(200).json({ status: "ok" });
  });

  router.post("/auth/register", dependencies.registerUserController.handle);
  router.post("/auth/login", dependencies.loginController.handle);

  router.use(dependencies.ensureAuthenticatedMiddleware.handle);

  router.post("/categories", authenticated(dependencies.createCategoryController.handle));
  router.get("/categories", authenticated(dependencies.listCategoriesController.handle));

  router.post("/transactions", authenticated(dependencies.createTransactionController.handle));
  router.get("/transactions", authenticated(dependencies.listTransactionsController.handle));
  router.patch("/transactions/:id/pay", authenticated(dependencies.markExpenseAsPaidController.handle));

  router.get("/reports/monthly-balance", authenticated(dependencies.getMonthlyBalanceController.handle));
  router.get("/reports/category-summary", authenticated(dependencies.getCategorySummaryController.handle));

  return router;
};
