// Separate teaching build with controlled faults. It has its own port and its own database and shows a permanent banner.
// Usage: npm run start:faulty            all controlled faults
//        npm run start:faulty -- CF-01   selected faults only
import { enableFaults, FAULTS, type FaultId } from './faults.ts';

process.env.PORT ??= '4311';
process.env.DEMO_DB ??= 'data/wrenfield-faulty.db';
const chosen = process.argv.slice(2).filter((a): a is FaultId => a in FAULTS);
enableFaults(chosen.length ? chosen : (Object.keys(FAULTS) as FaultId[]));
const { start } = await import('./start.ts');
await start('CONTROLLED FAULTY BUILD, for demonstration only');
