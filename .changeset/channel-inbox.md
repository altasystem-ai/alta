---
"@altasystem/sdk": minor
"@altasystem/cli": minor
---

The channel provider `world` is now `inbox`: the local inbox, the messages a renderer on the machine shows, with no
account and nothing leaving the machine. Its words no longer name a game ("The local inbox" / « La boîte de réception
locale », "will send its messages to the local inbox"). A chart writes `"prefer": ["inbox"]`, `"accept": ["inbox"]`,
`--bind channel=inbox`; the JSON schema, the fix of `chart.need-accept` and the provider table say `inbox`. The told
journal's line for an inbox the owner saw says `where: "inbox"`. The engine's word stays `none`. `world` is no longer
a provider: there is no alias.
