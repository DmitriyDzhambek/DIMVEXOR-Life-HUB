const databaseName = 'dimvexor-life-content'
const storeName = 'photos'
let databasePromise

function openDatabase() {
  if (!globalThis.indexedDB) {
    return Promise.reject(new Error('Браузер не поддерживает локальное хранилище фотографий.'))
  }

  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1)

      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(storeName)) {
          request.result.createObjectStore(storeName, { keyPath: 'id' })
        }
      }

      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error || new Error('Не удалось открыть хранилище фотографий.'))
    })
  }

  return databasePromise
}

export async function readAllMedia() {
  const database = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readonly')
    const request = transaction.objectStore(storeName).getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Не удалось загрузить фотографии.'))
    transaction.onabort = () => reject(transaction.error || new Error('Загрузка фотографий прервана.'))
  })
}

export async function writeMedia(record) {
  const database = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite')
    transaction.objectStore(storeName).put(record)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error || new Error('Не удалось сохранить фотографию.'))
    transaction.onabort = () => reject(transaction.error || new Error('Сохранение фотографии прервано.'))
  })
}

export async function deleteMedia(id) {
  const database = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite')
    transaction.objectStore(storeName).delete(id)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error || new Error('Не удалось удалить фотографию.'))
    transaction.onabort = () => reject(transaction.error || new Error('Удаление фотографии прервано.'))
  })
}
