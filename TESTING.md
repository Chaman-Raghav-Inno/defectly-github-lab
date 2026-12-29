# What to expect

`main` works as intended. The bugs below are planted.

## Staging (`develop`), all in `shop.js`

1. **Search is broken by capitals.** Searching `Mug` or `mug` finds nothing, though Enamel Mug is on sale.
2. **SPRING10 takes $10 off, not 10%.** With only a Wool Blanket ($68.00) the total is $58.00. It should be $61.20.
3. **Bad email addresses are accepted.** `bad` passes on the contact and checkout forms.

## Pull request #2 (`feature/order-notes`), for issue #1

- The note is optional: works
- The note is shown on the order page: works
- A note over 200 characters is refused: **broken**, the order goes through

## Settings to use

| Setting | Value |
| --- | --- |
| Environments to test | `*staging` |
| Staging URL | https://shop-staging-4fe672ec.up.railway.app |
| Gate branch | `main` |
| Test login | `demo@pinecone.example` / `Pinecone123!` |

Railway reports only a dashboard link to GitHub, so the Staging URL has to be entered. For pull requests,
`.github/workflows/preview.yml` reports the real address as the environment `pr-<number>`.

## Start a new check

```bash
git commit --allow-empty -m "Run the checks again" && git push
```

On `develop` this makes a staging deploy. On a pull request's branch it makes a new preview.
