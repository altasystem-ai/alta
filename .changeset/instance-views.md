---
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
---

A chart may give the page of its instance tabs of its own: the extension `alta.os` (`extensions["alta.os"].views`,
alta-os-extension-0.1), each view a list of sections of a closed list of kinds (`documents`, `flows`, `decisions`,
`values`) that name ids the chart declares. The SDK registers its validator (rules `os.extension`, `os.view`,
`os.text`, `os.section`, `os.kind`, `os.flow`, `os.value`) and its schema `alta.os-extension`; `GET /api/charts` gives
each row its checked `views`; the UI library reads them (`instanceTabs`, `viewOf`, `sectionDocuments`, `sectionFlows`,
`sectionDecisions`, `sectionValues`).
