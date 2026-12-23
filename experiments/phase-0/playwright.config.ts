import {defineConfig} from "@playwright/test";
export default defineConfig({
 testDir:"./e2e",fullyParallel:false,
 use:{baseURL:"http://127.0.0.1:4321",headless:true,launchOptions:{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:["--no-sandbox"]}},
 webServer:{command:"node scripts/serve-dist.mjs",url:"http://127.0.0.1:4321",reuseExistingServer:false,timeout:30000}
});
