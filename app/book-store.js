/**
 * Local book library.
 *
 * The source book and the edited pack are the reader's private material. They
 * live in IndexedDB on this computer, not in a server request or localStorage
 * (which is too small for a real book). The generated pack is safe to export;
 * the source Blob is only for local re-parsing.
 */

const DB_NAME = 'codefield-books';
const DB_VERSION = 1;
const STORE = 'books';
let databasePromise;

function hasIndexedDb() {
  return typeof indexedDB !== 'undefined';
}

export function openBookStore() {
  if (!hasIndexedDb()) return Promise.reject(new Error('Book storage is unavailable in this browser.'));
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(STORE)) {
          const store = database.createObjectStore(STORE, { keyPath: 'id' });
          store.createIndex('savedAt', 'savedAt');
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open the local book library.'));
      request.onblocked = () => reject(new Error('Close other Codefield tabs and try opening Book Studio again.'));
    });
  }
  return databasePromise;
}

function requestAsPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('The local book library request failed.'));
  });
}

function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('The local book library transaction failed.'));
    transaction.onabort = () => reject(transaction.error || new Error('The local book library transaction was aborted.'));
  });
}

export async function saveBook(book, sourceFile = null) {
  const database = await openBookStore();
  const transaction = database.transaction(STORE, 'readwrite');
  const record = {
    id: book.id,
    book,
    savedAt: new Date().toISOString(),
    sourceFile: sourceFile instanceof Blob ? sourceFile : null,
    sourceName: sourceFile?.name || book?.source?.fileName || ''
  };
  transaction.objectStore(STORE).put(record);
  await transactionDone(transaction);
  return record;
}

export async function listBooks() {
  const database = await openBookStore();
  const transaction = database.transaction(STORE, 'readonly');
  const records = await requestAsPromise(transaction.objectStore(STORE).getAll());
  return records
    .map(record => ({
      id: record.id,
      book: record.book,
      savedAt: record.savedAt,
      sourceName: record.sourceName || record.book?.source?.fileName || '',
      hasSource: Boolean(record.sourceFile)
    }))
    .sort((left, right) => String(right.savedAt).localeCompare(String(left.savedAt)));
}

export async function loadBook(id) {
  const database = await openBookStore();
  const transaction = database.transaction(STORE, 'readonly');
  return requestAsPromise(transaction.objectStore(STORE).get(id));
}

export async function deleteBook(id) {
  const database = await openBookStore();
  const transaction = database.transaction(STORE, 'readwrite');
  transaction.objectStore(STORE).delete(id);
  await transactionDone(transaction);
  return true;
}

export function formatBookBytes(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return '';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

