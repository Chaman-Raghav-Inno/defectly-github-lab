# Pinecone Supply

A small demo shop for testing GitHub deploy checks end to end. No dependencies, no database, nothing real is sold.

| Site | Branch | Address |
| --- | --- | --- |
| Production | `main` | https://shop-production-f426cbcd.up.railway.app |
| Staging | `develop` | https://shop-staging-4fe672ec.up.railway.app |
| Preview | each pull request | `https://shop-defectly-github-lab-pr-<number>.up.railway.app` |

Railway deploys all three. Run it locally with `npm start`, then open http://localhost:3000.

Demo login: `demo@pinecone.example` / `Pinecone123!`

`/version` returns the commit that is live. See [TESTING.md](TESTING.md) for the planted bugs.
