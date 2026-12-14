import { app } from "./app";
import { ENV } from "./config/env";
import { prisma } from "./config/prisma";

const server = app.listen(ENV.PORT, () => {
  console.log("==================================================================");
  console.log(`🚀 PCForge Commerce Engine is running live on: http://localhost:${ENV.PORT}`);
  console.log(`📡 Online Store: http://localhost:${ENV.PORT}/index.html`);
  console.log(`🛒 POS Terminal: http://localhost:${ENV.PORT}/pos.html`);
  console.log(`🛡️  Admin Portal: http://localhost:${ENV.PORT}/admin.html`);
  console.log(`🔗 API Base URL: http://localhost:${ENV.PORT}/api`);
  console.log("==================================================================");
});

// Graceful Shutdown
process.on("SIGINT", async () => {
  console.log("\nGracefully shutting down PCForge server...");
  server.close(async () => {
    await prisma.$disconnect();
    console.log("Database disconnected. Server exited safely.");
    process.exit(0);
  });
});

