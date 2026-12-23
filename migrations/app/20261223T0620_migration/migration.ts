#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/2acd431801407cb0f30163f08ceee0bc7c1193d213520ab882a0faa5a1816556/contract';
import startContract from '../../snapshots/2acd431801407cb0f30163f08ceee0bc7c1193d213520ab882a0faa5a1816556/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/c788395c9eb8b52e308c7971618ce0984dd508d6071329992504b697ee23d8f7/contract';
import endContract from '../../snapshots/c788395c9eb8b52e308c7971618ce0984dd508d6071329992504b697ee23d8f7/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'PurchaseNumberCounter',
        columns: [
          col('lastNumber', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('year', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['year'])],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
