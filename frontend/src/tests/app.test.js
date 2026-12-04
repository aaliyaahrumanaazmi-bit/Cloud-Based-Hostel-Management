import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Frontend Security & Role Routing', () => {
  it('never uses localStorage for auth tokens in API client', () => {
    const clientCode = fs.readFileSync(
      path.resolve(process.cwd(), 'src/api/client.js'),
      'utf-8'
    );
    expect(clientCode).toContain("credentials: 'include'");
    expect(clientCode).not.toContain('localStorage.setItem');
    expect(clientCode).not.toContain('localStorage.getItem');
  });
});
