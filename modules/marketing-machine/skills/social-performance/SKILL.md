---
name: social-performance
description: The company's Instagram and TikTok accounts - the week's figures, what worked, what to try.
---

# Social media: the company's accounts

- The flow `social-performance` runs on Monday at 06:30: it reads the posts of the last 7 days of the company's
  Instagram professional account and the latest videos of its TikTok account, with their figures, and writes a
  document of kind `social-performance`: what worked, what did not, two things to try.
- The accounts are named in the block `marketing-machine/budget`. Each network needs its own token, kept with the
  flows' secrets (INSTAGRAM_TOKEN, TIKTOK_TOKEN); both are read only and cost nothing.
- Every figure says the network and the dates. One week is not a trend.
