"""Loads a Hermes plugin as Hermes' gateway does (its folder, imported as a package, then `register(ctx)`) and plays
the steps given on standard input, a JSON list: { hook, with, cron? } or { tool, params }. Prints what each one answered
and the tools the plugin registered. Nothing of Hermes runs."""

import importlib.util
import json
import sys
import types

folder = sys.argv[1]
steps = json.load(sys.stdin)
sys.argv = ["hermes", "gateway", "run"]
hooks, tools, cron = {}, {}, {"now": None}


class Context:
    def register_hook(self, name, callback):
        hooks[name] = callback

    def register_tool(self, name, toolset, schema, handler):
        tools[name] = {"toolset": toolset, "schema": schema, "handler": handler}

    def current_cron_execution(self):
        return cron["now"]


spec = importlib.util.spec_from_file_location("hermes_plugin", f"{folder}/__init__.py", submodule_search_locations=[folder])
module = importlib.util.module_from_spec(spec)
sys.modules["hermes_plugin"] = module
sys.dont_write_bytecode = True
spec.loader.exec_module(module)
module.register(Context())

answers = []
for step in steps:
    if "tool" in step:
        answers.append(json.loads(tools[step["tool"]]["handler"](step["params"], session_id="s")))
        continue
    cron["now"] = types.SimpleNamespace(**step["cron"]) if step.get("cron") else None
    answers.append(hooks[step["hook"]](**step["with"]))
print(json.dumps({"answers": answers, "tools": {name: tool["toolset"] for name, tool in tools.items()}, "hooks": sorted(hooks)}))
