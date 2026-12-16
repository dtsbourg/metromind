// Read a JSON array of public timetable projections (no run or player IDs).
// node tools/precompute-reach.mjs networks.json
import { readFileSync, writeFileSync } from 'node:fs'
import { networkKey, computeReach, reachVersion } from '../server/reach.mjs'

const networks = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const values = {}
for (const plan of networks) values[networkKey(plan)] ??= computeReach(plan)
writeFileSync('server/reach.json', JSON.stringify({ version: reachVersion, values }, null, 2) + '\n')
