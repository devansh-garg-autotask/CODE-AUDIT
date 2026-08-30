import { Project, Team, GitCommit, LocalLLMConfig, RepoFile } from '../types';

export const initialProjects: Project[] = [];

export const initialTeams: Team[] = [];

export const initialCommits: GitCommit[] = [];

export const initialRepositories: Record<string, RepoFile[]> = {};

export const defaultLocalLLMConfig: LocalLLMConfig = {
  endpoint: 'http://localhost:11434',
  providerType: 'ollama',
  modelName: '',
  temperature: 0.2,
  maxTokens: 2048,
  connectionStatus: 'disconnected',
  customSystemPrompt: `You are an expert Academic Code Evaluator and Senior Computer Science Professor grading student Git commits.
Analyze student commit additions, modifications, and deletions in depth. Evaluate the work on an objective scale of 1.0 to 5.0, providing detailed justification, key marked actions, strengths, and recommendations.`,
};

export function createDefaultTeamRepository(): RepoFile[] {
  return [];
}
