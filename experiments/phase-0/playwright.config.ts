import {defineConfig} from "@playwright/test";
const sandbox=process.env.WATLAS_ALLOW_UNSANDBOXED_TEST_BROWSER!=="1";
export default defineConfig({
 testDir:"./e2e",fullyParallel:false,
 use:{baseURL:"http://127.0.0.1:4321",headless:true,launchOptions:{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,chromiumSandbox:sandbox}},
 webServer:{command:"node scripts/serve-dist.mjs",url:"http://127.0.0.1:4321",reuseExistingServer:false,timeout:30000}
});
