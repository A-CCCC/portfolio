// www.acsolutiondesigns.com: the portfolio, served from its GitHub Pages
// build (https://a-cccc.github.io/portfolio/) by the Worker in src/index.js.
import { defineConfig, exports } from "cf/config";

export default defineConfig({
  worker: {
    name: "acsolutiondesigns",
    entrypoint: "./src/index.js",
    compatibilityDate: "2026-12-01",
    domains: ["www.acsolutiondesigns.com"],
    // Glass Tanks one against one (src/tanks.js): the lobby, and a room for
    // each match
    exports: {
      TanksLobby: exports.durableObject({ storage: "sqlite" }),
      TanksRoom: exports.durableObject({ storage: "sqlite" }),
    },
    workersDev: false,
  },
});
