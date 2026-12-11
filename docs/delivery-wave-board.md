# Wave 1 board

- Public page: <https://codefield-y3obq4.freebuff.site/app/delivery-board.html#wave>
- Local page: <http://127.0.0.1:8765/app/delivery-board.html#wave>
- Contract: [parallel-delivery-wave.md](parallel-delivery-wave.md)

The Delivery Pulse page now opens with a four-column Kanban board. It shows the
first five independent cards after integration and the three phone cards that
wait in order. The weighted board below it stays the source of truth for the 44
release cards. The 22-card ranked table sits under the radar and above the
existing critical path.

## Columns

| Column | Cards |
| --- | --- |
| Ready | W2-PHONE-02, W2-PHONE-02C, W2-EDITOR-02 |
| Running | None. The first wave is integrated. |
| Verify | W1-COMPILER (browser smoke pending) |
| Done | W1-REPLACE, W1-LAYOUT, W1-QUALITY, W1-BOARD |

The Ready cards are serial. Each one needs the card above it to land first.
The first wave owned different files, so it finished in parallel. W1-QUALITY
reached a measured Layout Quality Index of 100 across three consecutive runs.

## Rank rule

Value is the card impact from 1 to 5. Effort is S, M, or L. Rank starts with
value, then readiness and the release chain. Effort lets a smaller card win
when the value is equal. A blocked card stays below a ready card with the same
value. The table lists the top 22 open and verify cards. It does not change the
card data or the weighted score.

## What ships

- `app/delivery-board.html` has the new `#wave` section and the `#wave-rank` table.
- `app/delivery-board.css` has the Kanban, card, and rank-table styles.
- `README.md` links the public board and the Wave 1 anchor.
- `app/projects.html` has a Delivery Pulse link in its header.
- The project map page already links the board in its header, hero, and footer.

## Refresh

The page uses the repository's route bundle. After a source edit, run the
normal build from the repository root:

```bash
npm run build
```

The build writes a new content-hashed bundle beside the page. Do not edit a
generated `route-*` file by hand. The local server serves the page at
`/app/delivery-board.html`.
