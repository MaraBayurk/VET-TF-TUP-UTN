import assert from 'node:assert/strict';
import test from 'node:test';
import { ejecutarEnTransaccion, rollbackWith, TransactionConnection } from './transaction';

class FakeConnection implements TransactionConnection {
  readonly calls: string[] = [];
  async beginTransaction(): Promise<void> { this.calls.push('begin'); }
  async commit(): Promise<void> { this.calls.push('commit'); }
  async rollback(): Promise<void> { this.calls.push('rollback'); }
  release(): void { this.calls.push('release'); }
}

test('successful transactional work commits and releases its connection', async () => {
  const connection = new FakeConnection();
  const result = await ejecutarEnTransaccion(connection, async () => 42);

  assert.equal(result, 42);
  assert.deepEqual(connection.calls, ['begin', 'commit', 'release']);
});

test('a failed operation rolls back, releases the connection and rethrows', async () => {
  const connection = new FakeConnection();
  await assert.rejects(
    ejecutarEnTransaccion(connection, async () => { throw new Error('write failed'); }),
    /write failed/,
  );
  assert.deepEqual(connection.calls, ['begin', 'rollback', 'release']);
});

test('an expected no-op rolls back without committing and returns its value', async () => {
  const connection = new FakeConnection();
  const result = await ejecutarEnTransaccion(connection, async () => rollbackWith(false));

  assert.equal(result, false);
  assert.deepEqual(connection.calls, ['begin', 'rollback', 'release']);
});
