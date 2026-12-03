export class PermanentAdapterError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PermanentError';
    this.isPermanent = true;
  }
}

export class TransientAdapterError extends Error {
  constructor(message) {
    super(message);
    this.name = 'TransientAdapterError';
    this.isPermanent = false;
  }
}

export class AdapterAbortedError extends Error {
  constructor(message = 'cancelled') {
    super(message);
    this.name = 'AdapterAbortedError';
    this.isPermanent = false;
  }
}