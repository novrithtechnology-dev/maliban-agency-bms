#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/e41c3e8570679ad6f119b6ee2038d8beb36ad7f72ad887fd83237b465160d17f/contract';
import endContract from '../../snapshots/e41c3e8570679ad6f119b6ee2038d8beb36ad7f72ad887fd83237b465160d17f/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'Attachment',
        columns: [
          col('fileName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('fileSize', 'int8', { codecRef: { codecId: 'pg/int8@1' } }),
          col('fileType', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('fileUrl', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('module', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('recordId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('uploadedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('uploadedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'AuditLog',
        columns: [
          col('action', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('ipAddress', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('module', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('newValues', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('oldValues', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('recordId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('tableName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'AuthRateLimit',
        columns: [
          col('attempts', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('blockedUntil', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('keyHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('scope', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('windowStartedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Case',
        columns: [
          col('caseCode', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('caseName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Category',
        columns: [
          col('categoryName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Cheque',
        columns: [
          col('amount', 'numeric(14,2)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('bankName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('branchName', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('chequeDate', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('chequeNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('chequeType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('partyName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('receivedDate', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('referenceNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'ChequeTransaction',
        columns: [
          col('chequeId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('newStatus', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('previousStatus', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('transactionDate', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('transactionType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'CreditBill',
        columns: [
          col('balanceAmount', 'numeric(14,2)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('billDate', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('billNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('customerId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('dueDate', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('paidAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('UNPAID'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('totalAmount', 'numeric(14,2)', {
            notNull: true,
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
        table: 'CreditPayment',
        columns: [
          col('amount', 'numeric(14,2)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('creditBillId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('paymentDate', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('paymentMethod', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('receiptNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('referenceNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Customer',
        columns: [
          col('address', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('creditLimit', 'numeric(14,2)', {
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('customerCode', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('customerName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('email', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('telephone', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'ExternalSale',
        columns: [
          col('areaName', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('routeName', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('summaryDate', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('summaryNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'ExternalSaleItem',
        columns: [
          col('billNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('cashCollection', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('chequeAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('chequeNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('creditGiven', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('dealerName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('discount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('externalSaleId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('grossSale', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('marketReturn', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('netSale', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('rotation', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Inventory',
        columns: [
          col('averageCost', 'numeric(14,4)', {
            notNull: true,
            default: lit('0.0000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 4 },
            },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('productId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantity', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('stockValue', 'numeric(14,2)', {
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
        table: 'NumberSequence',
        columns: [
          col('currentNumber', 'int8', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/int8@1' },
          }),
          col('documentType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('numberLength', 'int4', {
            notNull: true,
            default: lit(5),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('prefix', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'PasswordResetToken',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('expiresAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('tokenHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('usedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Product',
        columns: [
          col('baseUnitId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('caseId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('categoryId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('minimumStock', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('productName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sellingPrice', 'numeric(14,2)', {
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('sku', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('unitsPerCase', 'numeric(12,3)', {
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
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
        table: 'Purchase',
        columns: [
          col('balanceAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('discount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('paidAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('purchaseDate', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('purchaseNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('subtotal', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('supplierId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('supplierInvoiceNo', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('taxAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('totalAmount', 'numeric(14,2)', {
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
        table: 'PurchaseItem',
        columns: [
          col('additionalQuantity', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('baseQuantity', 'numeric(12,3)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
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
          col('discount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('productId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('purchaseId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('totalAmount', 'numeric(14,2)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('unitCost', 'numeric(14,4)', {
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
        table: 'ReturnBill',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('dealerName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('discountAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('originalBillNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('returnDate', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('returnNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('returnReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('subtotal', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('totalAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'ReturnBillItem',
        columns: [
          col('caseQuantity', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('itemName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('returnBillId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('totalAmount', 'numeric(14,2)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('totalUnit', 'numeric(12,3)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('unitPrice', 'numeric(14,4)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 4 },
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
        table: 'Role',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Sale',
        columns: [
          col('balanceAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('customerId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('discountAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('invoiceNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('paidAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('paymentStatus', 'text', {
            notNull: true,
            default: lit('UNPAID'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('saleDate', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('saleStatus', 'text', {
            notNull: true,
            default: lit('COMPLETED'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('subtotal', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('taxAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('totalAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'SaleItem',
        columns: [
          col('baseQuantity', 'numeric(12,3)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('caseQuantity', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('costPrice', 'numeric(14,4)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 4 },
            },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('discountAmount', 'numeric(14,2)', {
            notNull: true,
            default: lit('0.00'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('productId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('saleId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('totalAmount', 'numeric(14,2)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('unitPrice', 'numeric(14,4)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 4 },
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
          col('unitType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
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
        table: 'SalePayment',
        columns: [
          col('amount', 'numeric(14,2)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('paymentDate', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('paymentMethod', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('referenceNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('saleId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'StockTransaction',
        columns: [
          col('balanceAfter', 'numeric(12,3)', {
            notNull: true,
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
          col('createdById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('productId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantityIn', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('quantityOut', 'numeric(12,3)', {
            notNull: true,
            default: lit('0.000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 12, scale: 3 },
            },
          }),
          col('referenceId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('referenceType', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('totalCost', 'numeric(14,2)', {
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 2 },
            },
          }),
          col('transactionType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('unitCost', 'numeric(14,4)', {
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 14, scale: 4 },
            },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Supplier',
        columns: [
          col('address', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('contactPerson', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('email', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('supplierCode', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('supplierName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('telephone', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'SystemSetting',
        columns: [
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('settingKey', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('settingValue', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('updatedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Unit',
        columns: [
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('unitCode', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('unitName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'User',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('fullName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('passwordHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('roleId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('username', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'UserOtp',
        columns: [
          col('attempts', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('codeHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('consumedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('expiresAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('invalidatedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'UserSession',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('expiresAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('ipAddress', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('revokedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('tokenHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userAgent', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'AuthRateLimit',
        constraint: 'AuthRateLimit_scope_keyHash_key',
        columns: ['scope', 'keyHash'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Case',
        constraint: 'Case_caseCode_key',
        columns: ['caseCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Case',
        constraint: 'Case_caseName_key',
        columns: ['caseName'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Category',
        constraint: 'Category_categoryName_key',
        columns: ['categoryName'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CreditBill',
        constraint: 'CreditBill_billNumber_key',
        columns: ['billNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CreditPayment',
        constraint: 'CreditPayment_receiptNumber_key',
        columns: ['receiptNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Customer',
        constraint: 'Customer_customerCode_key',
        columns: ['customerCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ExternalSale',
        constraint: 'ExternalSale_summaryNumber_key',
        columns: ['summaryNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Inventory',
        constraint: 'Inventory_productId_key',
        columns: ['productId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'NumberSequence',
        constraint: 'NumberSequence_documentType_key',
        columns: ['documentType'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'PasswordResetToken',
        constraint: 'PasswordResetToken_tokenHash_key',
        columns: ['tokenHash'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Product',
        constraint: 'Product_sku_key',
        columns: ['sku'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Purchase',
        constraint: 'Purchase_purchaseNumber_key',
        columns: ['purchaseNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ReturnBill',
        constraint: 'ReturnBill_returnNumber_key',
        columns: ['returnNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Role',
        constraint: 'Role_name_key',
        columns: ['name'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Sale',
        constraint: 'Sale_invoiceNumber_key',
        columns: ['invoiceNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Supplier',
        constraint: 'Supplier_supplierCode_key',
        columns: ['supplierCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'SystemSetting',
        constraint: 'SystemSetting_settingKey_key',
        columns: ['settingKey'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Unit',
        constraint: 'Unit_unitCode_key',
        columns: ['unitCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Unit',
        constraint: 'Unit_unitName_key',
        columns: ['unitName'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'User',
        constraint: 'User_email_key',
        columns: ['email'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'User',
        constraint: 'User_username_key',
        columns: ['username'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'UserSession',
        constraint: 'UserSession_tokenHash_key',
        columns: ['tokenHash'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Attachment',
        index: 'Attachment_module_recordId_idx_136570d3',
        columns: ['module', 'recordId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Attachment',
        index: 'Attachment_uploadedById_idx_b92fad21',
        columns: ['uploadedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_module_createdAt_idx_0075a530',
        columns: ['module', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_tableName_recordId_idx_8e916420',
        columns: ['tableName', 'recordId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_userId_createdAt_idx_f726f04a',
        columns: ['userId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuditLog',
        index: 'AuditLog_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AuthRateLimit',
        index: 'AuthRateLimit_blockedUntil_idx_9ec5475b',
        columns: ['blockedUntil'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Category',
        index: 'Category_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Cheque',
        index: 'Cheque_chequeNumber_idx_7337cb6b',
        columns: ['chequeNumber'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Cheque',
        index: 'Cheque_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Cheque',
        index: 'Cheque_partyName_idx_46a71eca',
        columns: ['partyName'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Cheque',
        index: 'Cheque_status_chequeDate_idx_52300a89',
        columns: ['status', 'chequeDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ChequeTransaction',
        index: 'ChequeTransaction_chequeId_idx_01eb671e',
        columns: ['chequeId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ChequeTransaction',
        index: 'ChequeTransaction_chequeId_transactionDate_idx_c40702fb',
        columns: ['chequeId', 'transactionDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ChequeTransaction',
        index: 'ChequeTransaction_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CreditBill',
        index: 'CreditBill_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CreditBill',
        index: 'CreditBill_customerId_billDate_idx_2d40376d',
        columns: ['customerId', 'billDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CreditBill',
        index: 'CreditBill_customerId_idx_b2a8a46c',
        columns: ['customerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CreditBill',
        index: 'CreditBill_status_dueDate_idx_ec56e113',
        columns: ['status', 'dueDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CreditPayment',
        index: 'CreditPayment_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CreditPayment',
        index: 'CreditPayment_creditBillId_idx_0a6fd26b',
        columns: ['creditBillId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CreditPayment',
        index: 'CreditPayment_creditBillId_paymentDate_idx_f4d3e0eb',
        columns: ['creditBillId', 'paymentDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Customer',
        index: 'Customer_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Customer',
        index: 'Customer_customerName_idx_cd210f87',
        columns: ['customerName'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Customer',
        index: 'Customer_telephone_idx_4e646afc',
        columns: ['telephone'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ExternalSale',
        index: 'ExternalSale_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ExternalSale',
        index: 'ExternalSale_summaryDate_idx_afcb76d1',
        columns: ['summaryDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ExternalSaleItem',
        index: 'ExternalSaleItem_dealerName_idx_7feaf2ec',
        columns: ['dealerName'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ExternalSaleItem',
        index: 'ExternalSaleItem_externalSaleId_idx_54176b05',
        columns: ['externalSaleId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PasswordResetToken',
        index: 'PasswordResetToken_expiresAt_idx_6b6b8c10',
        columns: ['expiresAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PasswordResetToken',
        index: 'PasswordResetToken_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Product',
        index: 'Product_baseUnitId_idx_e973fd0f',
        columns: ['baseUnitId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Product',
        index: 'Product_caseId_idx_f7093793',
        columns: ['caseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Product',
        index: 'Product_categoryId_idx_15c304f2',
        columns: ['categoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Product',
        index: 'Product_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Product',
        index: 'Product_productName_idx_f598d44c',
        columns: ['productName'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Purchase',
        index: 'Purchase_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Purchase',
        index: 'Purchase_status_idx_e98638ab',
        columns: ['status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Purchase',
        index: 'Purchase_supplierId_idx_c4d9a8b9',
        columns: ['supplierId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Purchase',
        index: 'Purchase_supplierId_purchaseDate_idx_8cfa888d',
        columns: ['supplierId', 'purchaseDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PurchaseItem',
        index: 'PurchaseItem_productId_idx_5858600a',
        columns: ['productId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PurchaseItem',
        index: 'PurchaseItem_purchaseId_idx_10cddd2f',
        columns: ['purchaseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ReturnBill',
        index: 'ReturnBill_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ReturnBill',
        index: 'ReturnBill_dealerName_idx_7feaf2ec',
        columns: ['dealerName'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ReturnBill',
        index: 'ReturnBill_originalBillNumber_idx_982d8a60',
        columns: ['originalBillNumber'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ReturnBill',
        index: 'ReturnBill_returnDate_idx_f5c98545',
        columns: ['returnDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ReturnBillItem',
        index: 'ReturnBillItem_returnBillId_idx_329c569c',
        columns: ['returnBillId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Sale',
        index: 'Sale_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Sale',
        index: 'Sale_customerId_idx_b2a8a46c',
        columns: ['customerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Sale',
        index: 'Sale_customerId_saleDate_idx_a833d07b',
        columns: ['customerId', 'saleDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Sale',
        index: 'Sale_paymentStatus_saleStatus_idx_64989cb2',
        columns: ['paymentStatus', 'saleStatus'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Sale',
        index: 'Sale_saleDate_idx_a181b758',
        columns: ['saleDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'SaleItem',
        index: 'SaleItem_productId_idx_5858600a',
        columns: ['productId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'SaleItem',
        index: 'SaleItem_saleId_idx_b4c0fb73',
        columns: ['saleId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'SalePayment',
        index: 'SalePayment_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'SalePayment',
        index: 'SalePayment_saleId_idx_b4c0fb73',
        columns: ['saleId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'SalePayment',
        index: 'SalePayment_saleId_paymentDate_idx_b5f0969a',
        columns: ['saleId', 'paymentDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'StockTransaction',
        index: 'StockTransaction_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'StockTransaction',
        index: 'StockTransaction_productId_createdAt_idx_58d1a09b',
        columns: ['productId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'StockTransaction',
        index: 'StockTransaction_productId_idx_5858600a',
        columns: ['productId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'StockTransaction',
        index: 'StockTransaction_referenceType_referenceId_idx_d11658f3',
        columns: ['referenceType', 'referenceId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Supplier',
        index: 'Supplier_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Supplier',
        index: 'Supplier_supplierName_idx_618a7619',
        columns: ['supplierName'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'SystemSetting',
        index: 'SystemSetting_updatedById_idx_d0517c24',
        columns: ['updatedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'User',
        index: 'User_roleId_idx_ffccc9a4',
        columns: ['roleId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserOtp',
        index: 'UserOtp_expiresAt_idx_6b6b8c10',
        columns: ['expiresAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserOtp',
        index: 'UserOtp_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserSession',
        index: 'UserSession_expiresAt_idx_6b6b8c10',
        columns: ['expiresAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserSession',
        index: 'UserSession_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Attachment',
        foreignKey: {
          name: 'Attachment_uploadedById_fkey',
          columns: ['uploadedById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AuditLog',
        foreignKey: {
          name: 'AuditLog_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Category',
        foreignKey: {
          name: 'Category_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Cheque',
        foreignKey: {
          name: 'Cheque_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ChequeTransaction',
        foreignKey: {
          name: 'ChequeTransaction_chequeId_fkey',
          columns: ['chequeId'],
          references: { schema: 'public', table: 'Cheque', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ChequeTransaction',
        foreignKey: {
          name: 'ChequeTransaction_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CreditBill',
        foreignKey: {
          name: 'CreditBill_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CreditBill',
        foreignKey: {
          name: 'CreditBill_customerId_fkey',
          columns: ['customerId'],
          references: { schema: 'public', table: 'Customer', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CreditPayment',
        foreignKey: {
          name: 'CreditPayment_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CreditPayment',
        foreignKey: {
          name: 'CreditPayment_creditBillId_fkey',
          columns: ['creditBillId'],
          references: { schema: 'public', table: 'CreditBill', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Customer',
        foreignKey: {
          name: 'Customer_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ExternalSale',
        foreignKey: {
          name: 'ExternalSale_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ExternalSaleItem',
        foreignKey: {
          name: 'ExternalSaleItem_externalSaleId_fkey',
          columns: ['externalSaleId'],
          references: { schema: 'public', table: 'ExternalSale', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Inventory',
        foreignKey: {
          name: 'Inventory_productId_fkey',
          columns: ['productId'],
          references: { schema: 'public', table: 'Product', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PasswordResetToken',
        foreignKey: {
          name: 'PasswordResetToken_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Product',
        foreignKey: {
          name: 'Product_baseUnitId_fkey',
          columns: ['baseUnitId'],
          references: { schema: 'public', table: 'Unit', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Product',
        foreignKey: {
          name: 'Product_caseId_fkey',
          columns: ['caseId'],
          references: { schema: 'public', table: 'Case', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Product',
        foreignKey: {
          name: 'Product_categoryId_fkey',
          columns: ['categoryId'],
          references: { schema: 'public', table: 'Category', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Product',
        foreignKey: {
          name: 'Product_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Purchase',
        foreignKey: {
          name: 'Purchase_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Purchase',
        foreignKey: {
          name: 'Purchase_supplierId_fkey',
          columns: ['supplierId'],
          references: { schema: 'public', table: 'Supplier', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PurchaseItem',
        foreignKey: {
          name: 'PurchaseItem_productId_fkey',
          columns: ['productId'],
          references: { schema: 'public', table: 'Product', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PurchaseItem',
        foreignKey: {
          name: 'PurchaseItem_purchaseId_fkey',
          columns: ['purchaseId'],
          references: { schema: 'public', table: 'Purchase', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ReturnBill',
        foreignKey: {
          name: 'ReturnBill_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ReturnBillItem',
        foreignKey: {
          name: 'ReturnBillItem_returnBillId_fkey',
          columns: ['returnBillId'],
          references: { schema: 'public', table: 'ReturnBill', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Sale',
        foreignKey: {
          name: 'Sale_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Sale',
        foreignKey: {
          name: 'Sale_customerId_fkey',
          columns: ['customerId'],
          references: { schema: 'public', table: 'Customer', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'SaleItem',
        foreignKey: {
          name: 'SaleItem_productId_fkey',
          columns: ['productId'],
          references: { schema: 'public', table: 'Product', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'SaleItem',
        foreignKey: {
          name: 'SaleItem_saleId_fkey',
          columns: ['saleId'],
          references: { schema: 'public', table: 'Sale', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'SalePayment',
        foreignKey: {
          name: 'SalePayment_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'SalePayment',
        foreignKey: {
          name: 'SalePayment_saleId_fkey',
          columns: ['saleId'],
          references: { schema: 'public', table: 'Sale', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'StockTransaction',
        foreignKey: {
          name: 'StockTransaction_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'StockTransaction',
        foreignKey: {
          name: 'StockTransaction_productId_fkey',
          columns: ['productId'],
          references: { schema: 'public', table: 'Product', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Supplier',
        foreignKey: {
          name: 'Supplier_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'SystemSetting',
        foreignKey: {
          name: 'SystemSetting_updatedById_fkey',
          columns: ['updatedById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'User',
        foreignKey: {
          name: 'User_roleId_fkey',
          columns: ['roleId'],
          references: { schema: 'public', table: 'Role', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'UserOtp',
        foreignKey: {
          name: 'UserOtp_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'UserSession',
        foreignKey: {
          name: 'UserSession_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
