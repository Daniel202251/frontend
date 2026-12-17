# Copy Conventions

All user-facing copy lives in `copy/src/en.json` and is formatted via `t(key, values)` in `copy/src/index.ts`.

## Result States

- **Unknown / Unavailable**: State explicitly that the value or service could not be read or verified. Never substitute placeholder or example amounts, and never present an unverified amount as confirmed.
- **Pending / In-flight**: Indicate that the operation has been submitted or is awaiting network confirmation, and direct the user to keep or check the receipt link (`/receipt/<hash>`) before retrying.
- **Confirmed / Verified**: State that Stellar confirmed the transaction and that the displayed amounts come from the verified contract receipt.
