export interface Project {
  id: string;
  title: string;
  description: string;
  track: string;
  techStack: string[];
  milestones: Milestone[];
  createdAt?: string;
  updatedAt?: string;
}

export interface FileChange {
  filename: string;
  status: 'added' | 'modified' | 'deleted';
  additions: number;
  deletions: number;
  patch?: string;
  previousContent?: string;
  newContent?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  studentId?: string; // University Roll Number
  rollNumber?: string;
  phone?: string;
  course?: string;
  section?: string;
  password?: string;
  role?: string;
  avatar?: string;
}

export interface Team {
  id: string;
  name: string;
  assignedProjectId: string;
  projectApproach?: string;
  preferredFacultyMentor?: string;
  timestamp?: string;
  members: TeamMember[];
  gitRepoUrl: string;
  gitRepoName?: string;
  gitOrg?: string;
  gitBranch: string;
  repoCreatedInGithub?: boolean;
  repoStatus?: 'created' | 'synced' | 'pending_token_sync' | 'error';
  githubToken?: string;
  createdAt: string;
  updatedAt: string;
  totalCommits?: number;
  avgEvaluationScore?: number;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  description: string;
  deadline: string; // ISO or YYYY-MM-DD
  weightage: number; // percentage (e.g. 20)
  status: 'not_started' | 'in_progress' | 'submitted' | 'completed' | 'overdue';
  completionPercentage?: number; // 0 to 100%
  evaluationScore?: number; // 1 to 5
  evaluationJustification?: string;
  evaluatedAt?: string;
  order: number;
}

export interface FileExplanation {
  filePath: string;
  fileName?: string;
  points?: string[]; // brief point-wise explanation of what this file does
  pointWiseExplanation?: string[];
  lastUpdatedCommitHash?: string;
  lastUpdatedCommitMessage?: string;
  lastUpdatedAt?: string;
  updatedAt?: string;
  generatedByModel?: string;
}

export interface MilestoneProgressUpdate {
  milestoneId: string;
  title: string;
  completionPercentage: number; // 0 - 100
  status: 'completed' | 'in_progress'; // >90% => 'completed' (done), else 'in_progress' (pending)
  reasoning?: string;
}

export interface LLMEvaluation {
  score: number; // 1 to 5 scale
  justification: string;
  markedActions: {
    additionsSummary: string;
    updationsSummary: string;
    deletionsSummary: string;
    keyChanges: string[];
  };
  fileExplanations?: Record<string, string[]>; // filePath -> point-wise explanation list
  milestoneUpdates?: MilestoneProgressUpdate[];
  codeQuality: 'Needs Improvement' | 'Fair' | 'Good' | 'Very Good' | 'Exceptional';
  strengths: string[];
  improvements: string[];
  evaluatedAt: string;
  evaluatedByModel: string;
  serverEndpoint: string;
}

export interface GitCommit {
  id: string;
  teamId: string;
  projectId: string;
  commitHash: string;
  shortHash: string;
  authorName: string;
  authorEmail: string;
  authorStudentId?: string;
  timestamp: string;
  message: string;
  branch: string;
  stats: {
    additions: number;
    deletions: number;
    totalFiles: number;
  };
  fileChanges: FileChange[];
  evaluation?: LLMEvaluation;
}

export type LLMProviderType = 'ollama' | 'lm-studio' | 'openai-compatible' | 'vllm' | 'custom' | 'gemini';

export interface LocalLLMConfig {
  endpoint: string;
  modelName: string;
  providerType: LLMProviderType;
  apiKey?: string;
  customSystemPrompt?: string;
  temperature: number;
  maxTokens: number;
  connectionStatus: 'connected' | 'disconnected' | 'testing' | 'error';
  lastTestedAt?: string;
  latencyMs?: number;
  errorMessage?: string;
}

export interface ExcelImportResult<T> {
  success: boolean;
  importedCount: number;
  items: T[];
  errors: Array<{ row: number; column?: string; message: string }>;
  warnings: Array<{ row: number; message: string }>;
}

export interface RepoFile {
  path: string; // e.g. "src/perception/voxel_filter.py"
  name: string;
  content: string;
  language?: string;
  isBinary?: boolean;
  mimeType?: string;
  sizeBytes?: number;
  updatedAt?: string;
}

export interface TeamRepository {
  teamId: string;
  repoName: string;
  branch: string;
  files: RepoFile[];
}

export type UserRole = 'admin' | 'student';

export interface StudentSession {
  student: TeamMember;
  team: Team;
  project?: Project;
}
