import { describe, it, expect } from 'vitest';
import { ExportService } from '../services/exportService';

describe('ExportService', () => {
  it('should generate CSV and trigger download', () => {
    const data = [
      { id: 1, name: 'Alice' },
      { id: 2, name: 'Bob' },
    ];
    // spy on createElement and appendChild / click sequence
    const originalCreate = document.createElement;
    let created: any;
    document.createElement = (tag: string) => {
      created = { tag, setAttribute: () => {}, click: () => {}, href: '', download: '' } as any;
      return created;
    } as any;

    ExportService.downloadCSV(data, 'test.csv');
    expect(created).toBeDefined();
    expect(created.download).toBe('test.csv');

    // restore
    document.createElement = originalCreate;
  });
});