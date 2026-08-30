import { FileChange } from '../types';

/**
 * Generates unified git diff patch between old content and new content
 */
export function generateUnifiedDiff(filename: string, oldContent: string, newContent: string, isNewFile: boolean = false, isDeleted: boolean = false): { patch: string; additions: number; deletions: number; status: 'added' | 'modified' | 'deleted' } {
  if (isNewFile) {
    const lines = newContent ? newContent.split('\n') : [];
    const patch = `@@ -0,0 +1,${lines.length} @@\n` + lines.map((l) => `+${l}`).join('\n');
    return {
      patch,
      additions: lines.length,
      deletions: 0,
      status: 'added',
    };
  }

  if (isDeleted) {
    const lines = oldContent ? oldContent.split('\n') : [];
    const patch = `@@ -1,${lines.length} +0,0 @@\n` + lines.map((l) => `-${l}`).join('\n');
    return {
      patch,
      additions: 0,
      deletions: lines.length,
      status: 'deleted',
    };
  }

  const oldLines = oldContent.split('\n');
  const newLines = newContent.split('\n');

  let additions = 0;
  let deletions = 0;
  const patchLines: string[] = [];

  // Simple line-by-line diff generator
  let i = 0;
  let j = 0;

  while (i < oldLines.length || j < newLines.length) {
    if (i < oldLines.length && j < newLines.length && oldLines[i] === newLines[j]) {
      patchLines.push(` ${oldLines[i]}`);
      i++;
      j++;
    } else if (j < newLines.length && (i >= oldLines.length || !oldLines.slice(i).includes(newLines[j]))) {
      patchLines.push(`+${newLines[j]}`);
      additions++;
      j++;
    } else if (i < oldLines.length) {
      patchLines.push(`-${oldLines[i]}`);
      deletions++;
      i++;
    }
  }

  const patch = `@@ -1,${oldLines.length} +1,${newLines.length} @@\n` + patchLines.slice(0, 100).join('\n');

  return {
    patch,
    additions,
    deletions,
    status: additions > 0 || deletions > 0 ? 'modified' : 'modified',
  };
}
