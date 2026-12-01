import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { expect, it } from 'vitest';
import { setOrderStatus } from '../src/lib/db';

it('does not confirm two stale orders against the same stock or process a transition twice', async () => {
  const sqlite = new DatabaseSync(':memory:');
  try {
    sqlite.exec(readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8'));
    sqlite.exec(`
      INSERT INTO products (slug, title, category, price) VALUES ('test', 'Test', 'celular', 1000);
      INSERT INTO variants (product_id, color_name, stock) VALUES (1, 'Negro', 3), (1, 'Blanco', 2);
      INSERT INTO orders (customer_name, city, address, items, total) VALUES
        ('Test', 'Cúcuta', 'Test', '[]', 2000), ('Test', 'Cúcuta', 'Test', '[]', 3000);
    `);

    const db = {
      prepare: (sql: string) => ({
        bind: (...params: (number | string)[]) => () => sqlite.prepare(sql).all(...params),
      }),
      batch: async (statements: (() => unknown[])[]) => {
        sqlite.exec('BEGIN');
        try {
          const results = statements.map((execute) => ({ results: execute() }));
          sqlite.exec('COMMIT');
          return results;
        } catch (error) {
          sqlite.exec('ROLLBACK');
          throw error;
        }
      },
    } as unknown as D1Database;

    const stock = () => sqlite.prepare('SELECT stock FROM variants ORDER BY id').all().map((row) => row.stock);
    const statuses = () => sqlite.prepare('SELECT status FROM orders ORDER BY id').all().map((row) => row.status);
    const first = [{ variantId: 1, delta: -2 }];
    const second = [{ variantId: 2, delta: -1 }, { variantId: 1, delta: -2 }];

    expect(await Promise.all([
      setOrderStatus(db, 1, 'pending', 'confirmed', first),
      setOrderStatus(db, 2, 'pending', 'confirmed', second),
    ])).toEqual([true, false]);
    expect(stock()).toEqual([1, 2]);
    expect(statuses()).toEqual(['confirmed', 'pending']);

    expect(await setOrderStatus(db, 1, 'pending', 'confirmed', first)).toBe(false);
    const restock = [{ variantId: 1, delta: 2 }];
    expect(await Promise.all([
      setOrderStatus(db, 1, 'confirmed', 'cancelled', restock),
      setOrderStatus(db, 1, 'confirmed', 'cancelled', restock),
    ])).toEqual([true, false]);
    expect(stock()).toEqual([3, 2]);
    expect(statuses()).toEqual(['cancelled', 'pending']);
  } finally {
    sqlite.close();
  }
});
