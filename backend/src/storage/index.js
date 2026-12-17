import { config } from '../config.js';
import { createAzureStorage } from './azure.js';

// Azure Blob Storage (private container; files are streamed through the API).
export let storage;

export async function initStorage() {
  storage = await createAzureStorage(config.azureBlob);
  return storage;
}
