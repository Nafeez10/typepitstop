export interface TransactionContext {
  readonly __brand: 'TransactionContext';
}

export interface IUnitOfWork {
  run<TResult>(work: (transaction: TransactionContext) => Promise<TResult>): Promise<TResult>;
}

