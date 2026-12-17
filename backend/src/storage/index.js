import { config } from '../config.js';

// Switch provider via STORAGE_PROVIDER=local|azure
export let storage;

export async function initStorage() {
  if (config.storageProvider === 'azure') {
    const { createAzureStorage } = await import('./azure.js');
    storage = await createAzureStorage(config.azureBlob);
  } else {
    const { createLocalStorage } = await import('./local.js');
    storage = createLocalStorage({ dir: config.local.uploadDir });
  }
  return storage;
}
