import { app } from "./app.js";
import { connectDatabase } from "./config/db.js";
import { env } from "./config/env.js";

async function startServer(): Promise<void> {
  if (env.mongoUri) {
    await connectDatabase();
  } else {
    console.warn("Warning: MONGODB_URI is empty. Set it in backend/.env to connect to MongoDB.");
  }

  app.listen(env.port, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

startServer().catch((error: unknown) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
