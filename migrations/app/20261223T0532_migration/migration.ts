#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/2acd431801407cb0f30163f08ceee0bc7c1193d213520ab882a0faa5a1816556/contract';
import endContract from '../../snapshots/2acd431801407cb0f30163f08ceee0bc7c1193d213520ab882a0faa5a1816556/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e41c3e8570679ad6f119b6ee2038d8beb36ad7f72ad887fd83237b465160d17f/contract';
import startContract from '../../snapshots/e41c3e8570679ad6f119b6ee2038d8beb36ad7f72ad887fd83237b465160d17f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'PurchaseItem',
        column: col('sellingPrice', 'numeric(14,2)', {
          notNull: true,
          default: lit('0.00'),
          codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 14, scale: 2 } },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
