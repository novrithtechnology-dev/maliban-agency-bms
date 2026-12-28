#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/bb6dec903dcee2e152d6d62e72abef49331a5c9807b8c939b1067423189fa99f/contract';
import endContract from '../../snapshots/bb6dec903dcee2e152d6d62e72abef49331a5c9807b8c939b1067423189fa99f/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/c788395c9eb8b52e308c7971618ce0984dd508d6071329992504b697ee23d8f7/contract';
import startContract from '../../snapshots/c788395c9eb8b52e308c7971618ce0984dd508d6071329992504b697ee23d8f7/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'LoadingSummary',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('invoiceDate', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('invoiceNumbers', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('netSalesAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('postedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('postedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('remarks', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('salesRepId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('summaryNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('totalReturnAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('totalSalesAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'LoadingSummaryItem',
        columns: [
          col('caseQuantity', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('freeQuantity', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('invoiceQuantity', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('lineAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('loadingSummaryId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('netSalesQuantity', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('netStockDeduction', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('productId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('returnFreeQuantity', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('returnQuantity', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('totalQuantity', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('unitQuantity', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('unitRate', 'numeric(14,4)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 4 },
            },
          }),
          col('unitsPerCase', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'SalesRep',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('repName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'LoadingSummary',
        constraint: 'LoadingSummary_summaryNumber_key',
        columns: ['summaryNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'SalesRep',
        constraint: 'SalesRep_repName_key',
        columns: ['repName'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'LoadingSummary',
        index: 'LoadingSummary_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'LoadingSummary',
        index: 'LoadingSummary_invoiceDate_idx_c797c2a1',
        columns: ['invoiceDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'LoadingSummary',
        index: 'LoadingSummary_postedById_idx_fa804b55',
        columns: ['postedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'LoadingSummary',
        index: 'LoadingSummary_salesRepId_idx_8282d603',
        columns: ['salesRepId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'LoadingSummary',
        index: 'LoadingSummary_salesRepId_invoiceDate_idx_80d977be',
        columns: ['salesRepId', 'invoiceDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'LoadingSummary',
        index: 'LoadingSummary_status_idx_e98638ab',
        columns: ['status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'LoadingSummaryItem',
        index: 'LoadingSummaryItem_loadingSummaryId_idx_3a8db0f4',
        columns: ['loadingSummaryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'LoadingSummaryItem',
        index: 'LoadingSummaryItem_productId_idx_5858600a',
        columns: ['productId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'LoadingSummary',
        foreignKey: {
          name: 'LoadingSummary_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'LoadingSummary',
        foreignKey: {
          name: 'LoadingSummary_postedById_fkey',
          columns: ['postedById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'LoadingSummary',
        foreignKey: {
          name: 'LoadingSummary_salesRepId_fkey',
          columns: ['salesRepId'],
          references: { schema: 'public', table: 'SalesRep', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'LoadingSummaryItem',
        foreignKey: {
          name: 'LoadingSummaryItem_loadingSummaryId_fkey',
          columns: ['loadingSummaryId'],
          references: { schema: 'public', table: 'LoadingSummary', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'LoadingSummaryItem',
        foreignKey: {
          name: 'LoadingSummaryItem_productId_fkey',
          columns: ['productId'],
          references: { schema: 'public', table: 'Product', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
