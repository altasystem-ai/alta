# space-lead

An agent chart that leads its space (RFC 0020): `space.roles.lead` names its agent `director`, the one agent of the
space that speaks to the owner. It gives the plugin `posts-calendar` with `"share": "space"`: its MCP server `posts` is
registered once per space, and another chart of the space uses it with `"space": { "uses": ["mcp:posts"] }`
(`examples/chart-agent/social-posts`). Its `SOUL.md` names the space with the render mark `{{space_title}}`.

Check it: `alta lint examples/chart-agent/space-lead`.
