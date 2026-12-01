export interface TransactionConnection {
  beginTransaction(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
  release(): void;
}

interface RollbackResult<T> {
  readonly transactionAction: 'rollback';
  readonly value: T;
}

export const rollbackWith = <T>(value: T): RollbackResult<T> => ({
  transactionAction: 'rollback',
  value,
});

const isRollbackResult = <T>(value: unknown): value is RollbackResult<T> =>
  typeof value === 'object' && value !== null &&
  'transactionAction' in value && value.transactionAction === 'rollback';

/** Ejecuta una operación atómica y siempre libera la conexión adquirida. */
export const ejecutarEnTransaccion = async <C extends TransactionConnection, T>(
  connection: C,
  operation: (connection: C) => Promise<T | RollbackResult<T>>,
): Promise<T> => {
  let iniciada = false;
  try {
    await connection.beginTransaction();
    iniciada = true;
    const result = await operation(connection);

    if (isRollbackResult<T>(result)) {
      iniciada = false;
      await connection.rollback();
      return result.value;
    }

    await connection.commit();
    iniciada = false;
    return result;
  } catch (error) {
    if (iniciada) {
      iniciada = false;
      try {
        await connection.rollback();
      } catch {
        // Preservar el error original de la operación transaccional.
      }
    }
    throw error;
  } finally {
    connection.release();
  }
};
