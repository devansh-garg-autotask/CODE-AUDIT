import JSZip from 'jszip';
import { RepoFile } from '../types';

// Binary file extensions
const BINARY_EXTENSIONS = new Set([
  // Images
  'png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico', 'bmp', 'tiff', 'avif',
  // Videos
  'mp4', 'webm', 'ogg', 'mov', 'avi', 'mkv', 'flv', 'wmv',
  // Audio
  'mp3', 'wav', 'aac', 'flac', 'm4a', 'oga',
  // Documents / Archives / Executables
  'pdf', 'zip', 'tar', 'gz', '7z', 'rar', 'bin', 'exe', 'dll', 'so', 'dylib', 'woff', 'woff2', 'ttf', 'eot'
]);

export function getMimeType(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const mimeMap: Record<string, string> = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    svg: 'image/svg+xml',
    webp: 'image/webp',
    ico: 'image/x-icon',
    bmp: 'image/bmp',
    avif: 'image/avif',
    mp4: 'video/mp4',
    webm: 'video/webm',
    ogg: 'video/ogg',
    mov: 'video/quicktime',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    aac: 'audio/aac',
    flac: 'audio/flac',
    pdf: 'application/pdf',
    zip: 'application/zip',
    json: 'application/json',
    txt: 'text/plain',
    md: 'text/markdown',
    html: 'text/html',
    css: 'text/css',
    js: 'text/javascript',
    ts: 'text/typescript',
    tsx: 'text/typescript-jsx',
    jsx: 'text/javascript-jsx',
    py: 'text/x-python',
    go: 'text/x-go',
    java: 'text/x-java',
    c: 'text/x-c',
    cpp: 'text/x-c++',
  };
  return mimeMap[ext] || (isBinaryFilename(filename) ? 'application/octet-stream' : 'text/plain');
}

export function isBinaryFilename(filename: string): boolean {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  return BINARY_EXTENSIONS.has(ext);
}

export function detectLanguage(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const langMap: Record<string, string> = {
    py: 'python',
    js: 'javascript',
    jsx: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    json: 'json',
    md: 'markdown',
    html: 'html',
    css: 'css',
    scss: 'scss',
    go: 'go',
    java: 'java',
    c: 'c',
    cpp: 'cpp',
    h: 'c',
    hpp: 'cpp',
    cs: 'csharp',
    rs: 'rust',
    rb: 'ruby',
    php: 'php',
    sh: 'bash',
    bash: 'bash',
    sql: 'sql',
    yaml: 'yaml',
    yml: 'yaml',
    toml: 'toml',
    xml: 'xml',
    circom: 'circom',
    sol: 'solidity',
    png: 'image',
    jpg: 'image',
    jpeg: 'image',
    gif: 'image',
    svg: 'image',
    webp: 'image',
    mp4: 'video',
    webm: 'video',
    mp3: 'audio',
    wav: 'audio',
    pdf: 'pdf',
  };
  return langMap[ext] || 'text';
}

/**
 * Reads a single browser File object into a RepoFile
 */
export async function readFileAsRepoFile(file: File, relativePath?: string): Promise<RepoFile> {
  const filePath = (relativePath || (file as any).webkitRelativePath || file.name).replace(/^\/+/, '');
  const fileName = filePath.split('/').pop() || file.name;
  const mimeType = file.type || getMimeType(filePath);
  const isBinary = isBinaryFilename(filePath) || mimeType.startsWith('image/') || mimeType.startsWith('video/') || mimeType.startsWith('audio/') || mimeType.includes('pdf');

  if (isBinary) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        resolve({
          path: filePath,
          name: fileName,
          content: dataUrl,
          language: detectLanguage(filePath),
          isBinary: true,
          mimeType,
          sizeBytes: file.size,
          updatedAt: new Date().toISOString(),
        });
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  } else {
    const textContent = await file.text();
    return {
      path: filePath,
      name: fileName,
      content: textContent,
      language: detectLanguage(filePath),
      isBinary: false,
      mimeType,
      sizeBytes: file.size,
      updatedAt: new Date().toISOString(),
    };
  }
}

/**
 * Extracts a ZIP archive file into an array of RepoFiles
 */
export async function extractZipArchive(zipBlobOrFile: Blob | File): Promise<RepoFile[]> {
  const zip = new JSZip();
  const zipData = await zip.loadAsync(zipBlobOrFile);
  const repoFiles: RepoFile[] = [];

  const entries = Object.entries(zipData.files);
  for (const [relativePath, zipEntry] of entries) {
    if (zipEntry.dir) continue;
    // Skip OS metadata files
    if (relativePath.includes('__MACOSX') || relativePath.includes('.DS_Store')) continue;

    const cleanPath = relativePath.replace(/^\/+/, '');
    const fileName = cleanPath.split('/').pop() || cleanPath;
    const isBinary = isBinaryFilename(cleanPath);
    const mimeType = getMimeType(cleanPath);

    if (isBinary) {
      const base64Data = await zipEntry.async('base64');
      const dataUrl = `data:${mimeType};base64,${base64Data}`;
      repoFiles.push({
        path: cleanPath,
        name: fileName,
        content: dataUrl,
        language: detectLanguage(cleanPath),
        isBinary: true,
        mimeType,
        updatedAt: new Date().toISOString(),
      });
    } else {
      const text = await zipEntry.async('text');
      repoFiles.push({
        path: cleanPath,
        name: fileName,
        content: text,
        language: detectLanguage(cleanPath),
        isBinary: false,
        mimeType,
        updatedAt: new Date().toISOString(),
      });
    }
  }

  return repoFiles;
}

/**
 * Recursively parses FileSystemEntry items from Drag and Drop dataTransfer
 */
export async function parseDroppedEntries(dataTransfer: DataTransfer): Promise<RepoFile[]> {
  const repoFiles: RepoFile[] = [];

  // Check if items support webkitGetAsEntry
  const items = dataTransfer.items;
  if (items && items.length > 0 && typeof items[0].webkitGetAsEntry === 'function') {
    const entries: any[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === 'file') {
        const entry = item.webkitGetAsEntry();
        if (entry) {
          entries.push(entry);
        }
      }
    }

    async function traverseEntry(entry: any, pathSoFar: string = ''): Promise<void> {
      if (entry.isFile) {
        return new Promise<void>((resolve) => {
          entry.file(async (file: File) => {
            try {
              const fullPath = pathSoFar ? `${pathSoFar}/${entry.name}` : entry.name;
              if (file.name.endsWith('.zip')) {
                const unzipped = await extractZipArchive(file);
                repoFiles.push(...unzipped);
              } else {
                const repoFile = await readFileAsRepoFile(file, fullPath);
                repoFiles.push(repoFile);
              }
            } catch (err) {
              console.warn('Error reading file entry:', err);
            }
            resolve();
          });
        });
      } else if (entry.isDirectory) {
        const dirReader = entry.createReader();
        const currentDirPath = pathSoFar ? `${pathSoFar}/${entry.name}` : entry.name;

        const readAllEntries = (): Promise<any[]> => {
          return new Promise((resolve) => {
            dirReader.readEntries((results: any[]) => {
              resolve(results || []);
            });
          });
        };

        let batch: any[] = await readAllEntries();
        while (batch.length > 0) {
          for (const childEntry of batch) {
            await traverseEntry(childEntry, currentDirPath);
          }
          batch = await readAllEntries();
        }
      }
    }

    for (const entry of entries) {
      await traverseEntry(entry);
    }

    return repoFiles;
  }

  // Fallback to standard dataTransfer.files
  if (dataTransfer.files && dataTransfer.files.length > 0) {
    for (let i = 0; i < dataTransfer.files.length; i++) {
      const file = dataTransfer.files[i];
      if (file.name.endsWith('.zip')) {
        const unzipped = await extractZipArchive(file);
        repoFiles.push(...unzipped);
      } else {
        const repoFile = await readFileAsRepoFile(file);
        repoFiles.push(repoFile);
      }
    }
  }

  return repoFiles;
}

/**
 * Parses an array of File objects (e.g. from file/folder inputs)
 */
export async function parseUploadedFiles(fileList: File[]): Promise<RepoFile[]> {
  const result: RepoFile[] = [];
  for (const file of fileList) {
    if (file.name.endsWith('.zip')) {
      const unzipped = await extractZipArchive(file);
      result.push(...unzipped);
    } else {
      const relativePath = (file as any).webkitRelativePath || file.name;
      const repoFile = await readFileAsRepoFile(file, relativePath);
      result.push(repoFile);
    }
  }
  return result;
}
