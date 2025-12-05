import { describe, it, expect } from 'vitest';
import { docClient } from './client';

describe('DynamoDB Client', () => {
  it('exports docClient instance', () => {
    expect(docClient).toBeDefined();
    expect(docClient).toHaveProperty('send');
  });

  it('docClient is a DynamoDBDocumentClient instance', () => {
    expect(docClient.constructor.name).toBe('DynamoDBDocumentClient');
  });

  it('docClient has send method for executing commands', () => {
    expect(typeof docClient.send).toBe('function');
  });

  it('client module can be imported successfully', async () => {
    const clientModule = await import('./client');
    expect(clientModule).toHaveProperty('docClient');
  });
});
