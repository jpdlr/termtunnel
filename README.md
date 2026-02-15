# TermTunnel

TermTunnel is a secure browser-to-terminal bridge with short-lived tokens and command approval rules.

## Security model (MVP)

- Admin key required to mint short-lived command tokens
- Command policy blocks dangerous patterns by default
- Safe read-only commands auto-approve
- Riskier commands require explicit admin approval

## Endpoints

- `GET /health`
- `POST /token`
- `POST /command/request`
- `POST /command/:id/approve`
- `GET /command/:id`

## Quick start

```bash
npm install
npm run dev
```

Default admin key: `dev-admin-key` (override with `TERMTUNNEL_ADMIN_KEY`).

## License

MIT
