# Binance Spot Testnet (future separate module)
This project intentionally sends no exchange orders. If you later build a separate testnet module:
1. Create a Binance Spot Test Network account and API key there only.
2. Never put API secrets in GitHub Pages, HTML, JavaScript, localStorage, or this repository.
3. Keep keys on a private server/Worker secret store; restrict permissions and IPs.
4. Start with testnet-only order endpoints and explicit kill switch.
5. Add idempotency, order-state reconciliation, rate-limit handling, and audit logs before any live deployment.
No testnet order module is included in this release.
