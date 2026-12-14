# social-posts

An agent chart installed once per space (RFC 0020): two spaces of one machine can each have their own instance, with
their own values, their own browser sessions and their own agents (`atelier-nord--writer` in the runtime).

- `space.roles.marketing`: its agent `writer` holds the role `marketing` in its space, so another chart can address it
  by role.
- `space.requires: ["lead"]`: it installs only in a space where another instance holds the role `lead`
  (`examples/chart-agent/space-lead`); otherwise the catalog greys it (`Blocked`, `RoleMissing`).
- `space.uses: ["mcp:posts"]`: it uses the space's shared server `posts`, declared by the lead's chart; its agent may
  then name `mcp.posts.list_posts`.

Check it: `alta lint examples/chart-agent/social-posts`.
