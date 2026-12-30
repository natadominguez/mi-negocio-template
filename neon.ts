import { defineConfig } from "@neon/config/v1";

export default defineConfig({
    auth: true,
    functions: {
        api: {
            name: "ventas api",
            source: "functions/api/index.ts",
        },
    },
});
