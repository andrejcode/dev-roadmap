#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/60320303dd2ba93526ca98a55b297ea88bcd12d89a506f0edb136ec027601d84/contract';
import endContract from '../../snapshots/60320303dd2ba93526ca98a55b297ea88bcd12d89a506f0edb136ec027601d84/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/c7c1c89a57c9b0106305185f758bfe7d9e721e83344363182144fe982208c2d5/contract';
import startContract from '../../snapshots/c7c1c89a57c9b0106305185f758bfe7d9e721e83344363182144fe982208c2d5/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'roadmap',
        column: col('deletedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
