# Devvit Developer Experience Lab

Daily Memory Grid is the reference application used to evaluate Devvit's developer experience.

In the WATCH test, the official Devvit 0.15.6 harness committed a stale write after a competing writer changed the watched key. Hosted Devvit aborted the transaction and preserved the competing value. The same test sequence therefore leaves the hosted conflict-handling path unexercised in the mock.

| Tested behavior | Official harness 0.15.6 | Hosted Devvit | Stock Redis 7.2.5 |
|---|---|---|---|
| EXEC after intervening SET | Returned success; stale value stored | Threw `2 UNKNOWN: redis: transaction failed`; winner retained, queued rank absent | Null EXEC reply; winner retained, queued rank absent |
| HMGET with zero fields | Returned [] | Threw `3 INVALID_ARGUMENT: HMGET requires at least one field` | Rejected wrong arity |
| One named missing field | [null] | [null] | [null] |

The original plugin passed **3/6 targeted controls**. An isolated candidate passed **6/6**, one public-SDK integration test, and a separate multiple-key lifecycle check. It delegates WATCH and the tested queued SET/ZADD operations to a single backing-store transaction. Other queued operations and the complete upstream suite remain outside its validated scope. [Implementation and acceptance tests](docs/redis.md)

## Reproduce locally

Use Node **24.18.0**, npm, a POSIX shell and the standard patch utility. From the repository root:

```sh
(cd app && npm ci && npm run test:types && npm run lint && npm run build)
(cd app && npm run test:unit && npm run test:redis)
(cd app && ./node_modules/.bin/tsc --ignoreConfig --noEmit --types node --allowImportingTsExtensions --skipLibCheck --module nodenext --target es2022 test/contracts/*.mts)
./reproductions/run-redis-controls.sh baseline
```

The baseline command intentionally exits 1: the changed-key conflict, change-and-restore conflict and empty HMGET each fail a desired-contract assertion. Run the following separately; each should exit zero. The runner patches a temporary copy of the installed package.

```sh
./reproductions/run-redis-controls.sh candidate
./reproductions/run-redis-controls.sh sdk
./reproductions/run-redis-controls.sh lifecycle
```

## Daily Memory Grid

Memorize five cells on a 4×4 grid and reconstruct the pattern after five seconds. The app uses one daily Redis hash for a signed-in player's first accepted score, leaderboard and recent history. To play a local practice round after building, run `npm --prefix app run preview:local` and open http://127.0.0.1:4173/. Local reproduction requires no Reddit credentials. For an authorized hosted playtest, register your own app, replace the placeholder name in app/devvit.json, sign in with the CLI and explicitly name your private test community. [Game instructions](app/README.md) · [official playtest guide](https://developers.reddit.com/docs/guides/tools/playtest)

## Findings and recommendations

| Area | Finding | Recommendation |
|---|---|---|
| WATCH transaction parity | The mock applied the stale write. | Check for a conflict before applying any queued writes. Assert that the competing value survives and the queued rank entry stays absent. [Redis controls](docs/redis.md) |
| HMGET argument validation | An empty field list succeeded in the mock and failed on the host. | Reject zero fields and retain the named-missing-field control. [Hosted results](evidence/hosted-redis.json) |
| Redis balance documentation | The example tried to read a balance from a transaction handle. | Read through the base client after WATCH and reconcile uncertain outcomes before retrying. [Corrected example](app/test/contracts/transaction-corrected.mts) |
| React starter documentation | The pinned README recommended Node 22 and named a missing type-check script. | Align the README with the starter’s Node 24 requirement and its `test:types` script. [Starter patch](reproductions/react-starter-readme.patch) |
| Scheduler testing | The harness records a due job without dispatching its handler when the application clock advances. | Pass the recorded payload to the handler and assert its side effect. [Documentation examples](docs/examples.md) |
| Development iteration | Across three warm edits each, median time was 17.426 s to client installation acknowledgment and 15.211 s to a changed server response in a remote log. | Report bundle output, installation acknowledgment and remote response separately. Browser rendering was untimed. [Measurements and limits](docs/benchmarks.md) |

The game derives from Reddit's React starter. The mock patch modifies Reddit's published Redis package. The lab adds game logic, controls and experimental changes; no upstream endorsement is implied. The app and lab notices are in [LICENSE](LICENSE), and the Redis package's accompanying notice is in [REDIS-LICENSE](reproductions/REDIS-LICENSE).
