import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z
    .string({
      required_error: "NEXT_PUBLIC_API_URL is required",
      invalid_type_error: "NEXT_PUBLIC_API_URL must be a string",
    })
    .min(1, "NEXT_PUBLIC_API_URL must not be empty")
    .url("NEXT_PUBLIC_API_URL must be a valid URL"),
  NEXT_PUBLIC_STELLAR_NETWORK: z.enum(["testnet", "mainnet", "futurenet"], {
    errorMap: (issue, ctx) => ({
      message:
        issue.code === "invalid_type" && ctx.data === undefined
          ? "NEXT_PUBLIC_STELLAR_NETWORK is required"
          : "NEXT_PUBLIC_STELLAR_NETWORK must be one of: testnet, mainnet, futurenet",
    }),
  }),
});

export type Env = z.infer<typeof envSchema>;

function formatErrors(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const path = issue.path.join(".");
      return `  - ${path}: ${issue.message}`;
    })
    .join("\n");
}

function validateEnv(rawEnv: Record<string, string | undefined>): Env {
  const parsed = envSchema.safeParse({
    NEXT_PUBLIC_API_URL: rawEnv.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_STELLAR_NETWORK: rawEnv.NEXT_PUBLIC_STELLAR_NETWORK,
  });

  if (!parsed.success) {
    throw new Error(
      `Invalid environment variables:\n${formatErrors(parsed.error)}\n\n` +
        "Please check your .env file and ensure all required NEXT_PUBLIC_* variables are set correctly.",
    );
  }

  return parsed.data;
}

/**
 * Next.js only inlines `NEXT_PUBLIC_*` values into the browser bundle when they
 * are read with a literal `process.env.NAME` expression, so read them one by one
 * here instead of passing `process.env` around.
 */
function readPublicEnv(): Record<string, string | undefined> {
  return {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_STELLAR_NETWORK: process.env.NEXT_PUBLIC_STELLAR_NETWORK,
  };
}

const skipValidation = process.env.SKIP_ENV_VALIDATION === "true";

function loadEnv(): Env {
  const raw = readPublicEnv();
  if (!skipValidation) {
    return validateEnv(raw);
  }
  // Type-check / test mode: fall back to raw values with safe defaults.
  return {
    NEXT_PUBLIC_API_URL: raw.NEXT_PUBLIC_API_URL ?? "",
    NEXT_PUBLIC_STELLAR_NETWORK:
      (raw.NEXT_PUBLIC_STELLAR_NETWORK as Env["NEXT_PUBLIC_STELLAR_NETWORK"] | undefined) ??
      "testnet",
  };
}

const env: Env = loadEnv();

export { env, validateEnv };
export default env;
