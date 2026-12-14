"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const env_1 = require("./config/env");
const prisma_1 = require("./config/prisma");
const server = app_1.app.listen(env_1.ENV.PORT, () => {
    console.log("==================================================================");
    console.log(`🚀 PCForge Commerce Engine is running live on: http://localhost:${env_1.ENV.PORT}`);
    console.log(`📡 Online Store: http://localhost:${env_1.ENV.PORT}/index.html`);
    console.log(`🛒 POS Terminal: http://localhost:${env_1.ENV.PORT}/pos.html`);
    console.log(`🛡️  Admin Portal: http://localhost:${env_1.ENV.PORT}/admin.html`);
    console.log(`🔗 API Base URL: http://localhost:${env_1.ENV.PORT}/api`);
    console.log("==================================================================");
});
// Graceful Shutdown
process.on("SIGINT", async () => {
    console.log("\nGracefully shutting down PCForge server...");
    server.close(async () => {
        await prisma_1.prisma.$disconnect();
        console.log("Database disconnected. Server exited safely.");
        process.exit(0);
    });
});
