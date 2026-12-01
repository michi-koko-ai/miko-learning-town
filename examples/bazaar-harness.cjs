/* Run with Node: node examples/bazaar-harness.cjs Mint parcel P7 */
const E = require('../dist/bazaar-engine');
const [tenant = 'Mint', query = 'parcel', parcel = 'P7'] = process.argv.slice(2);
if (!E.tenants.includes(tenant)) throw Error('Choose Mint or Coral');
const rev = 8,
  store = E.shop(),
  defs = E.search(E.inventory(tenant, rev), query);
console.log(
  'Scoped search:',
  tenant,
  'R' + rev,
  defs.map((d) => d.name),
  '· toy tokens',
  E.budget(defs),
);
const tool = defs.find((d) => d.name === 'parcel.track');
if (tool) {
  const receipt = E.invoke(
    {
      tenant,
      rev,
      loaded: { tenant, rev, defs },
      proposed: { name: tool.name, args: { ticket: parcel } },
      op: 'sample-read',
    },
    store,
  );
  console.log(JSON.stringify(receipt, null, 2));
} else console.log('Tracking schema was not returned for this query.');
let cursor = null,
  count = 0;
do {
  const { response } = E.listPage(tenant, rev, cursor, ++count);
  console.log(
    'Ferry page',
    count,
    response.result.tools.map((t) => t.name),
  );
  cursor = response.result.nextCursor;
} while (cursor);
