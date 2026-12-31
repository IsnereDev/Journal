import { db } from "@/shared/db/client";
import { createAccountUseCases } from "../application/account-use-cases";
import { createDrizzleAccountRepository } from "./drizzle-account-repository";

export const accounts = createAccountUseCases(
  createDrizzleAccountRepository(db),
);
