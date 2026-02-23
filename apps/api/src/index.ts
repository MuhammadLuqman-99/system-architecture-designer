import { buildServer } from "./app";
import { env } from "./env";

async function main() {
  const app = buildServer();
  try {
    await app.listen({
      host: "0.0.0.0",
      port: env.port
    });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

void main();
