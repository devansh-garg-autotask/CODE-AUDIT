import JSZip from 'jszip';
import { RepoFile, Team } from '../types';

/**
 * Packs repository files into a ZIP archive and triggers browser download
 */
export async function downloadRepositoryZip(team: Team, files: RepoFile[]) {
  const zip = new JSZip();
  const repoSlug = team.gitRepoName || team.name.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
  const rootFolder = zip.folder(repoSlug) || zip;

  // Add all files
  if (files && files.length > 0) {
    for (const file of files) {
      if (file.isBinary || file.content?.startsWith('data:')) {
        const base64Data = file.content.includes(';base64,')
          ? file.content.split(';base64,')[1]
          : file.content;
        rootFolder.file(file.path, base64Data, { base64: true });
      } else {
        rootFolder.file(file.path, file.content || '');
      }
    }
  } else {
    // Add default README
    rootFolder.file(
      'README.md',
      `# ${team.name}\n\nProject repository assigned to **${team.name}** under **${team.gitOrg || 'krmu-ai-club-2026'}**.`
    );
  }

  const content = await zip.generateAsync({ type: 'blob' });
  const downloadUrl = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = `${repoSlug}-main.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(downloadUrl);
}
