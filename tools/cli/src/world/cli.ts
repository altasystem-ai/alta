// The `alta` binary: the engine CLI (../main.ts) with the apps it ships registered. The build's entry
// (tools/cli/build.mjs), so the engine CLI itself never imports an app.
import "./index";

export * from "../main";
