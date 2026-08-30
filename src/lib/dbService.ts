import {
  db,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  onSnapshot,
} from './firebase';
import { Team, Project, GitCommit, RepoFile, LocalLLMConfig, FileExplanation } from '../types';
import { ensureMemberCredentials } from '../utils/credentialUtils';

// Collection references
const TEAMS_COLLECTION = 'teams';
const PROJECTS_COLLECTION = 'projects';
const COMMITS_COLLECTION = 'commits';
const REPOSITORIES_COLLECTION = 'repositories';
const SETTINGS_COLLECTION = 'settings';
const FILE_EXPLANATIONS_COLLECTION = 'file_explanations';

/**
 * Removes undefined fields to prevent Firestore serialization errors
 */
function sanitizeForFirestore<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return null as any;
  }
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeForFirestore(item)) as any;
  }
  if (typeof obj === 'object') {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined) {
        cleaned[key] = sanitizeForFirestore(value);
      }
    }
    return cleaned as any;
  }
  return obj;
}

export const dbService = {
  // --- Teams ---
  subscribeTeams: (onUpdate: (teams: Team[]) => void) => {
    return onSnapshot(collection(db, TEAMS_COLLECTION), (snapshot) => {
      const teams = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Team[];
      onUpdate(teams);
    });
  },

  saveTeam: async (team: Team) => {
    // Ensure all team members have roll number username and password generated
    const securedMembers = team.members ? ensureMemberCredentials(team.members) : [];
    const teamToSave: Team = {
      ...team,
      members: securedMembers,
      updatedAt: team.updatedAt || new Date().toISOString(),
    };
    const docRef = doc(db, TEAMS_COLLECTION, teamToSave.id);
    const cleaned = sanitizeForFirestore(teamToSave);
    await setDoc(docRef, cleaned);
    return teamToSave;
  },

  updateMemberPassword: async (teamId: string, memberId: string, newPassword: string) => {
    const docRef = doc(db, TEAMS_COLLECTION, teamId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const teamData = snap.data() as Team;
      const updatedMembers = (teamData.members || []).map((m) =>
        m.id === memberId || m.rollNumber === memberId || m.studentId === memberId
          ? { ...m, password: newPassword }
          : m
      );
      const updatedTeam: Team = {
        ...teamData,
        members: updatedMembers,
        updatedAt: new Date().toISOString(),
      };
      await setDoc(docRef, sanitizeForFirestore(updatedTeam));
      return updatedTeam;
    }
    return null;
  },

  deleteTeam: async (teamId: string) => {
    await deleteDoc(doc(db, TEAMS_COLLECTION, teamId));
    // Also delete repository document
    await deleteDoc(doc(db, REPOSITORIES_COLLECTION, teamId));
  },

  // --- Projects ---
  subscribeProjects: (onUpdate: (projects: Project[]) => void) => {
    return onSnapshot(collection(db, PROJECTS_COLLECTION), (snapshot) => {
      const projects = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Project[];
      onUpdate(projects);
    });
  },

  saveProject: async (project: Project) => {
    const docRef = doc(db, PROJECTS_COLLECTION, project.id);
    const cleaned = sanitizeForFirestore(project);
    await setDoc(docRef, cleaned);
  },

  deleteProject: async (projectId: string) => {
    await deleteDoc(doc(db, PROJECTS_COLLECTION, projectId));
  },

  // --- Commits ---
  subscribeCommits: (onUpdate: (commits: GitCommit[]) => void) => {
    return onSnapshot(collection(db, COMMITS_COLLECTION), (snapshot) => {
      const commits = snapshot.docs.map((doc) => {
        const data = doc.data() as any;
        return {
          id: doc.id,
          teamId: data.teamId || '',
          projectId: data.projectId || '',
          commitHash: data.commitHash || '',
          shortHash: data.shortHash || (data.commitHash ? data.commitHash.substring(0, 7) : ''),
          authorName: data.authorName || 'Student',
          authorEmail: data.authorEmail || '',
          authorStudentId: data.authorStudentId || '',
          message: data.message || '',
          timestamp: data.timestamp || new Date().toISOString(),
          branch: data.branch || 'main',
          stats: data.stats || { additions: 0, deletions: 0, totalFiles: 0 },
          fileChanges: Array.isArray(data.fileChanges) ? data.fileChanges : [],
          evaluation: data.evaluation,
        } as GitCommit;
      });
      // Sort newest commits first
      commits.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      onUpdate(commits);
    });
  },

  saveCommit: async (commit: GitCommit) => {
    const docRef = doc(db, COMMITS_COLLECTION, commit.id);
    // User requested: Save in database ONLY commit message, timestamp, and core identifiers (teamId, projectId, commitHash, author, etc.), NEVER save fileChanges, diff patches or large payloads.
    const minimalCommitRecord: Partial<GitCommit> = {
      id: commit.id,
      teamId: commit.teamId || '',
      projectId: commit.projectId || '',
      commitHash: commit.commitHash || '',
      shortHash: commit.shortHash || (commit.commitHash ? commit.commitHash.substring(0, 7) : ''),
      authorName: commit.authorName || 'Student',
      authorEmail: commit.authorEmail || '',
      authorStudentId: commit.authorStudentId || '',
      message: commit.message || '',
      timestamp: commit.timestamp || new Date().toISOString(),
      branch: commit.branch || 'main',
      stats: {
        additions: commit.stats?.additions || 0,
        deletions: commit.stats?.deletions || 0,
        totalFiles: commit.stats?.totalFiles || 0,
      },
      fileChanges: [], // Strictly empty in Firestore database to prevent >1MB size overflow
      evaluation: commit.evaluation
        ? {
            score: commit.evaluation.score,
            justification: (commit.evaluation.justification || '').slice(0, 1000),
            codeQuality: commit.evaluation.codeQuality || 'Good',
            evaluatedAt: commit.evaluation.evaluatedAt || new Date().toISOString(),
            evaluatedByModel: commit.evaluation.evaluatedByModel || '',
            serverEndpoint: '',
            strengths: (commit.evaluation.strengths || []).slice(0, 5),
            improvements: (commit.evaluation.improvements || []).slice(0, 5),
            markedActions: {
              additionsSummary: (commit.evaluation.markedActions?.additionsSummary || '').slice(0, 200),
              updationsSummary: (commit.evaluation.markedActions?.updationsSummary || '').slice(0, 200),
              deletionsSummary: (commit.evaluation.markedActions?.deletionsSummary || '').slice(0, 200),
              keyChanges: (commit.evaluation.markedActions?.keyChanges || []).slice(0, 5),
            },
          }
        : undefined,
    };
    const cleaned = sanitizeForFirestore(minimalCommitRecord);
    await setDoc(docRef, cleaned);
  },

  // --- Repositories (Lightweight Mode: File contents are retrieved directly from Git repo, never stored in Firestore database) ---
  subscribeRepositories: (_onUpdate: (repos: Record<string, RepoFile[]>) => void) => {
    // Repositories are retrieved live from GitHub repo via /api/git/sync-repo
    return () => {};
  },

  saveRepositoryFiles: async (_teamId: string, _files: RepoFile[]) => {
    // Intentionally no-op: File content is strictly stored in Git repository, not in app Firestore database
  },

  purgeRepositoryFilesFromFirestore: async () => {
    try {
      const snap = await getDocs(collection(db, REPOSITORIES_COLLECTION));
      for (const d of snap.docs) {
        await deleteDoc(doc(db, REPOSITORIES_COLLECTION, d.id));
      }
    } catch (err) {
      console.warn('Could not purge repository files from Firestore:', err);
    }
  },

  // --- File Explanations (Point-wise LLM summaries per file in repository) ---
  subscribeAllFileExplanations: (onUpdate: (allExplanations: Record<string, Record<string, FileExplanation>>) => void) => {
    return onSnapshot(collection(db, FILE_EXPLANATIONS_COLLECTION), (snapshot) => {
      const result: Record<string, Record<string, FileExplanation>> = {};
      snapshot.docs.forEach((d) => {
        const teamId = d.id;
        const data = d.data() as { files?: FileExplanation[] };
        const fileMap: Record<string, FileExplanation> = {};
        if (Array.isArray(data.files)) {
          data.files.forEach((f) => {
            if (f && f.filePath) {
              fileMap[f.filePath] = f;
            }
          });
        }
        result[teamId] = fileMap;
      });
      onUpdate(result);
    });
  },

  saveFileExplanations: async (teamId: string, explanations: FileExplanation[]) => {
    if (!teamId) return;
    const docRef = doc(db, FILE_EXPLANATIONS_COLLECTION, teamId);
    
    // Fetch existing explanations to merge updates without losing unaffected files
    const snap = await getDoc(docRef);
    let existingList: FileExplanation[] = [];
    if (snap.exists()) {
      const data = snap.data() as { files?: FileExplanation[] };
      if (Array.isArray(data.files)) {
        existingList = data.files;
      }
    }

    const mergedMap = new Map<string, FileExplanation>();
    existingList.forEach((f) => mergedMap.set(f.filePath, f));
    explanations.forEach((f) => mergedMap.set(f.filePath, f));

    const finalFiles = Array.from(mergedMap.values());
    const payload = sanitizeForFirestore({
      teamId,
      files: finalFiles,
      updatedAt: new Date().toISOString(),
    });
    await setDoc(docRef, payload);
  },

  deleteFileExplanation: async (teamId: string, filePath: string) => {
    if (!teamId || !filePath) return;
    const docRef = doc(db, FILE_EXPLANATIONS_COLLECTION, teamId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data() as { files?: FileExplanation[] };
      const currentFiles = Array.isArray(data.files) ? data.files : [];
      const updatedFiles = currentFiles.filter((f) => f.filePath !== filePath && f.filePath !== filePath.replace(/^\/+/, ''));
      await setDoc(docRef, sanitizeForFirestore({
        teamId,
        files: updatedFiles,
        updatedAt: new Date().toISOString(),
      }));
    }
  },

  deleteFolderExplanations: async (teamId: string, folderPath: string) => {
    if (!teamId || !folderPath) return;
    const cleanFolder = folderPath.replace(/^\/+|\/+$/g, '');
    const prefix = `${cleanFolder}/`;
    const docRef = doc(db, FILE_EXPLANATIONS_COLLECTION, teamId);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data() as { files?: FileExplanation[] };
      const currentFiles = Array.isArray(data.files) ? data.files : [];
      const updatedFiles = currentFiles.filter((f) => !f.filePath.startsWith(prefix) && f.filePath !== cleanFolder);
      await setDoc(docRef, sanitizeForFirestore({
        teamId,
        files: updatedFiles,
        updatedAt: new Date().toISOString(),
      }));
    }
  },

  // --- LLM Config ---
  subscribeLLMConfig: (onUpdate: (config: LocalLLMConfig) => void) => {
    return onSnapshot(doc(db, SETTINGS_COLLECTION, 'llm_config'), (snapshot) => {
      if (snapshot.exists()) {
        onUpdate(snapshot.data() as LocalLLMConfig);
      }
    });
  },

  saveLLMConfig: async (config: LocalLLMConfig) => {
    const docRef = doc(db, SETTINGS_COLLECTION, 'llm_config');
    const cleaned = sanitizeForFirestore(config);
    await setDoc(docRef, cleaned);
  },

  // --- Clear / Fix Commit History ---
  clearAllCommits: async () => {
    // 1. Delete all commits from Firestore
    try {
      const snap = await getDocs(collection(db, COMMITS_COLLECTION));
      for (const d of snap.docs) {
        await deleteDoc(doc(db, COMMITS_COLLECTION, d.id));
      }
    } catch (err) {
      console.warn('Could not clear commits collection:', err);
    }

    // 2. Reset totalCommits counter to 0 across all teams
    try {
      const teamsSnap = await getDocs(collection(db, TEAMS_COLLECTION));
      for (const tDoc of teamsSnap.docs) {
        const teamData = tDoc.data() as Team;
        await setDoc(doc(db, TEAMS_COLLECTION, tDoc.id), {
          ...teamData,
          totalCommits: 0,
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn('Could not reset team commit counters:', err);
    }
  },

  // --- Wipe Database ---
  wipeDatabase: async () => {
    const collectionsToClear = [
      TEAMS_COLLECTION,
      PROJECTS_COLLECTION,
      COMMITS_COLLECTION,
      REPOSITORIES_COLLECTION,
      SETTINGS_COLLECTION,
      'students',
      'credentials',
    ];
    for (const colName of collectionsToClear) {
      try {
        const snap = await getDocs(collection(db, colName));
        for (const d of snap.docs) {
          await deleteDoc(doc(db, colName, d.id));
        }
      } catch (err) {
        console.warn(`Could not clear collection ${colName}:`, err);
      }
    }
  },
};
