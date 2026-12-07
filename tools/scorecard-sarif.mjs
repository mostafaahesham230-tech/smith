#!/usr/bin/env node
/* Turn an OSSF Scorecard JSON result into SARIF 2.1.0 so the checks land in the
   code scanning tab next to CodeQL. The official action publishes SARIF itself,
   but its container image cannot be pulled right now (gcr.io refuses the pull),
   so the CLI result is mapped here instead of dropping the check. */
import { readFileSync, writeFileSync } from 'node:fs';

const [, , input = 'scorecard.json', output = 'scorecard.sarif'] = process.argv;
const data = JSON.parse(readFileSync(input, 'utf8'));
const score = typeof data.score === 'number' ? data.score : 0;
const checks = data.checks || [];

const rules = checks.map((c) => ({
  id: 'scorecard/' + c.name,
  name: c.name,
  shortDescription: { text: c.name + ' (score ' + c.score + '/10)' },
  fullDescription: { text: (c.details || []).join(' ') || c.reason || c.name },
  help: { text: (c.details || []).join('\n') || c.reason || '' },
  // Scorecard checks are project hygiene, not code vulnerabilities: keep them at
  // note level so they do not read as high-severity security alerts.
  properties: { tags: ['scorecard', 'hygiene'] },
}));

const results = checks
  .filter((c) => c.score < 10)
  .map((c) => ({
    ruleId: 'scorecard/' + c.name,
    level: 'note',
    message: { text: c.name + ': ' + c.score + '/10. ' + ((c.reason || '') + ' ' + (c.details || []).join(' ')).trim() },
    locations: [{ physicalLocation: { artifactLocation: { uri: 'SECURITY.md' } } }],
  }));

const sarif = {
  $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
  version: '2.1.0',
  runs: [{
    tool: {
      driver: {
        name: 'OSSF Scorecard',
        informationUri: 'https://github.com/ossf/scorecard',
        version: (data.date || '').slice(0, 10) || 'unknown',
        rules,
      },
    },
    properties: { score },
    results,
  }],
};

writeFileSync(output, JSON.stringify(sarif, null, 2) + '\n');
console.log('overall score ' + score + '/10');
for (const c of checks) console.log(String(c.score).padStart(2) + '/10  ' + c.name);
console.log('wrote ' + output + ' with ' + results.length + ' findings');
