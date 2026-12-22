"""demo_store: skeleton of a PAID connector (a store that sells ebooks), runnable offline.

By default it runs in mock mode: a fake catalogue, a fake order, a small TXT "book". Nothing is charged.
Use it to test the whole buy flow (search -> buy with caps -> source.json + spend.jsonl), then replace
the three marked parts with the real store API to build e.g. an automatic purchase connector.

    enabled: [..., demo_store]
    demo_store: {mock: true}
    purchase: {monthly_cap: {amount: 30, currency: EUR}}

    library-fetch search "demo systems thinking" --channel demo_store
    library-fetch buy demo_store:demo-001 --topic test --max 10 EUR --dry-run
    library-fetch buy demo_store:demo-001 --topic test --max 10 EUR

Rules for a real store (docs/CONNECTORS.md, "Paid connectors"):
  - DRM-protected files are kept as-is (flagged drm: true): fine for a reader device, but no chapters or notes.
    For notes, prefer DRM-free EPUB/PDF and official store APIs.
  - Prefer an official API. Browser automation of a checkout often breaks the store's terms of service.
  - Credentials: read from Keychain/env/SecretRef by NAME from cfg (e.g. api_key_env), never in the config.
  - purchase() raises NotBought when it is sure nothing was paid. Any other error (a timeout after the order) counts in
    the monthly cap, because the money may be gone.
  - purchase() re-quotes the live price and refuses if above max_price. The core also checks the quoted
    price, the monthly cap and logs everything; buy itself must be gated by human approval.
"""
import os

from library_fetch.channels.base import BaseChannel, NotBought, cand, score

CATALOGUE = [  # (1) replace with the store's search API
    {"sku": "demo-001", "title": "Demo Systems Thinking Primer", "author": "A. Example", "price": 7.5, "currency": "EUR"},
    {"sku": "demo-002", "title": "Demo Expensive Handbook", "author": "B. Example", "price": 89.0, "currency": "EUR"},
]


class Channel(BaseChannel):
    name = "demo_store"
    legal_note = "Paid purchases from one store, one book per human-approved buy. Mock mode by default."
    network = False  # a real store: True

    def mock(self):
        return self.cfg.get("mock", True)

    def available(self):
        if self.mock():
            return True, "mock mode (nothing is charged)"
        env = self.cfg.get("api_key_env")
        return (True, f"API key in env {env}") if env and os.environ.get(env) else (False, "set demo_store.api_key_env")

    def search(self, query):
        out = []
        for b in CATALOGUE:
            conf = score(query, b["title"], b["author"])
            if conf >= 0.5:
                out.append(cand(self.name, b["sku"], b["title"], b["author"], fmt="txt",
                                licence="purchased copy, personal use", url=f"https://store.example/{b['sku']}",
                                confidence=conf, downloadable=True,
                                price={"amount": b["price"], "currency": b["currency"]},
                                note="mock" if self.mock() else ""))
        return out

    def fetch(self, candidate, dest):
        raise RuntimeError("paid candidate: use `library-fetch buy` (get never buys)")

    def quote(self, sku):  # (2) replace with the store's live price endpoint
        b = next((b for b in CATALOGUE if b["sku"] == sku), None)
        if not b:
            raise RuntimeError(f"unknown sku {sku}")
        return b["price"], b["currency"]

    def purchase(self, candidate, dest, max_price):
        sku = candidate["id"].split(":", 1)[1]
        amount, cur = self.quote(sku)
        if cur != max_price["currency"] or amount > max_price["amount"]:
            raise NotBought(f"live price {amount} {cur} above cap {max_price['amount']} {max_price['currency']}: not bought")
        if not self.mock():  # (3) replace with: create order, pay, download the file
            raise NotBought("real purchase not implemented in the skeleton")
        os.makedirs(dest, exist_ok=True)
        path = os.path.join(dest, f"{sku}.txt")
        with open(path, "w", encoding="utf-8") as f:
            f.write(f"{candidate['title']}\n\nMock purchased book text for testing the buy flow.\n")
        return {"file": path, "order_id": f"mock-{sku}", "amount": amount, "currency": cur}
