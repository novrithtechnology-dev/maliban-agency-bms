import "dotenv/config";

process.env.APP_DATABASE_MODE = "integration-test";

function validateTestDatabase(): void {
  const databaseUrl = process.env.TEST_DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("TEST_DATABASE_URL is not configured.");
  }

  let parsedUrl: URL;

  try {
    parsedUrl = new URL(databaseUrl);
  } catch {
    throw new Error("TEST_DATABASE_URL is invalid.");
  }

  const databaseName = decodeURIComponent(
    parsedUrl.pathname.replace(/^\/+/, ""),
  );

  if (
    !["localhost", "127.0.0.1", "::1"].includes(parsedUrl.hostname) ||
    databaseName !== "business_management_test"
  ) {
    throw new Error(
      "Integration tests blocked. Only the local business_management_test database is allowed.",
    );
  }
}

validateTestDatabase();