// v0.21 adds passive counters. Allow only this specific pair of source digests
// when verifying archived runs. All requests, ledgers and decisions still have to match.
const currentEngine =
  'd63ee7401ed0c0715f0b629cf48e180680dda2f98e484c254c2c5858cdacc6e5'
const archiveEngine =
  '964184e502eb034160747b1cd525dee672fc32343a8ac9b51a8d5bd3e6459e93'
const currentAnnual =
  'a5ef2a6d51c2367d3a6bb7766af8d18818a5b2fc2ce3bdb9fb2ba64a8520b7e9'
const archiveAnnual =
  '0341eb08eb473ae6b1af4dbc05b1258f0719d7ca0e4be1459f98639f52864452'
export function compatibleAnnual(current, old) {
  return current === old || (current === currentAnnual && old === archiveAnnual)
}
export function replayReport(report, archive) {
  return report.engine === currentEngine && archive.engine === archiveEngine
    ? { ...report, engine: archiveEngine }
    : report
}
