import * as XLSX from 'xlsx';
import { Team, Project, Milestone, ExcelImportResult, TeamMember } from '../types';
import { ensureMemberCredentials } from './credentialUtils';

/**
 * Normalizes an object's keys for fuzzy matching
 */
function getFuzzyValue(row: Record<string, any>, keyPatterns: string[]): string {
  const rowKeys = Object.keys(row);
  for (const pattern of keyPatterns) {
    const pLower = pattern.toLowerCase().trim();
    for (const k of rowKeys) {
      const kLower = k.toLowerCase().trim();
      if (kLower === pLower || kLower.includes(pLower)) {
        const val = row[k];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return String(val).trim();
        }
      }
    }
  }
  return '';
}

/**
 * Generates and triggers download of the exact Excel template matching student teams structure
 */
export function downloadTeamsProjectsTemplate() {
  const sampleData = [
    {
      'Timestamp': '7-25-2026 13:36:05',
      'Team Name': 'Ruchika',
      'Select Project': '29 - AI Financial Advisory & M&A Target Screening System',
      'Brief Project Approach / Why your team select this project': 'Developing an AI-powered M&A Acquisition Target Screening System to simplify financial diligence and corporate valuation.',
      'Preferred Faculty Mentor (Optional)': 'Dr. A. Sharma (AI/ML Dept)',
      // Member 1
      'Full Name': 'Ruchika Jaiswal',
      'University Roll Number': '2401201164',
      'University Email': '2401201164@krmu.edu.in',
      'Phone Number': '9818329510',
      'Course': 'BCA ( AI & DS )',
      'Section': 'A',
      // Member 2
      'Full Name (Leave blank if not applicable)': '',
      'University Roll Number 2': '',
      'University Email 2': '',
      'Phone Number 2': '',
      'Course 2': '',
      'Section 2': '',
      // Member 3
      'Full Name (Leave blank if not applicable) 2': '',
      'University Roll Number 3': '',
      'University Email 3': '',
      'Phone Number 3': '',
      'Course 3': '',
      'Section 3': '',
      // Member 4
      'Full Name (Leave blank if not applicable) 3': '',
      'University Roll Number 4': '',
      'University Email 4': '',
      'Phone Number 4': '',
      'Course 4': '',
      'Section 4': '',
      // Member 5
      'Full Name (Leave blank if not applicable) 4': '',
      'University Roll Number 5': '',
      'University Email 5': '',
      'Phone Number 5': '',
      'Course 5': '',
      'Section 5': '',
    },
    {
      'Timestamp': '7-27-2026 13:20:20',
      'Team Name': 'SoleristicAI',
      'Select Project': '63 - AI Software Development & Code Intelligence Suite',
      'Brief Project Approach / Why your team select this project': 'Traditional software development involves time-consuming manual code reviews and bug regressions. We are building an intelligent AST diff analyzer.',
      'Preferred Faculty Mentor (Optional)': 'Prof. K. Verma',
      // Member 1
      'Full Name': 'Aditya Arya',
      'University Roll Number': '2501350072',
      'University Email': '2501350072@krmu.edu.in',
      'Phone Number': '9813146729',
      'Course': 'B-Tech CS FSD',
      'Section': 'B',
      // Member 2
      'Full Name (Leave blank if not applicable)': 'Aksh Chaudhary',
      'University Roll Number 2': '2501350069',
      'University Email 2': '2501350069@krmu.edu.in',
      'Phone Number 2': '8279-800211',
      'Course 2': 'B-Tech CS FSD',
      'Section 2': 'B',
      // Member 3
      'Full Name (Leave blank if not applicable) 2': 'Vipin Tanwar',
      'University Roll Number 3': '2501350071',
      'University Email 3': '2501350071@krmu.edu.in',
      'Phone Number 3': '9817198585',
      'Course 3': 'B-Tech CS FSD',
      'Section 3': 'B',
      // Member 4
      'Full Name (Leave blank if not applicable) 3': 'Tanishka Bhurjia',
      'University Roll Number 4': '2501730034',
      'University Email 4': '2501730034@krmu.edu.in',
      'Phone Number 4': '92204 86419',
      'Course 4': 'Btech(CSE AI / ML)',
      'Section 4': 'C',
      // Member 5
      'Full Name (Leave blank if not applicable) 4': '',
      'University Roll Number 5': '',
      'University Email 5': '',
      'Phone Number 5': '',
      'Course 5': '',
      'Section 5': '',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleData);
  
  // Set column widths for clean readability
  ws['!cols'] = [
    { wch: 20 }, // Timestamp
    { wch: 18 }, // Team Name
    { wch: 38 }, // Select Project
    { wch: 45 }, // Brief Project Approach
    { wch: 28 }, // Preferred Faculty Mentor
    // Member 1
    { wch: 20 }, // Full Name
    { wch: 18 }, // University Roll Number
    { wch: 26 }, // University Email
    { wch: 16 }, // Phone Number
    { wch: 18 }, // Course
    { wch: 10 }, // Section
    // Member 2
    { wch: 22 }, // Full Name 2
    { wch: 18 }, // University Roll Number 2
    { wch: 26 }, // University Email 2
    { wch: 16 }, // Phone Number 2
    { wch: 18 }, // Course 2
    { wch: 10 }, // Section 2
    // Member 3
    { wch: 22 }, // Full Name 3
    { wch: 18 }, // University Roll Number 3
    { wch: 26 }, // University Email 3
    { wch: 16 }, // Phone Number 3
    { wch: 18 }, // Course 3
    { wch: 10 }, // Section 3
    // Member 4
    { wch: 22 }, // Full Name 4
    { wch: 18 }, // University Roll Number 4
    { wch: 26 }, // University Email 4
    { wch: 16 }, // Phone Number 4
    { wch: 18 }, // Course 4
    { wch: 10 }, // Section 4
    // Member 5
    { wch: 22 }, // Full Name 5
    { wch: 18 }, // University Roll Number 5
    { wch: 26 }, // University Email 5
    { wch: 16 }, // Phone Number 5
    { wch: 18 }, // Course 5
    { wch: 10 }, // Section 5
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Student Teams Master');
  XLSX.writeFile(wb, 'KRMU_Student_Teams_Import_Template.xlsx');
}

/**
 * Generates and triggers download of a standardized Excel template for Milestones
 */
export function downloadMilestonesTemplate() {
  const sampleMilestones = [
    {
      'Project Title': '29 - AI Financial Advisory & M&A Target Screening System',
      'Milestone Title': 'M1: Financial Ratio Pipeline & Data Ingestion',
      'Description': 'Ingest balance sheets and compute P/E, EBITDA, and discounted cash flows via python financial scraper.',
      'Deadline (YYYY-MM-DD)': '2026-09-15',
      'Weightage (%)': 30,
      'Order': 1,
    },
    {
      'Project Title': '29 - AI Financial Advisory & M&A Target Screening System',
      'Milestone Title': 'M2: M&A Screening Algorithm & Multi-factor Scoring',
      'Description': 'Implement automated synergy evaluator and scoring metric for potential acquisition targets.',
      'Deadline (YYYY-MM-DD)': '2026-10-05',
      'Weightage (%)': 35,
      'Order': 2,
    },
    {
      'Project Title': '29 - AI Financial Advisory & M&A Target Screening System',
      'Milestone Title': 'M3: Interactive Dashboard & Valuation Export',
      'Description': 'React and Tailwind dashboard with interactive charts and exportable diligence reports.',
      'Deadline (YYYY-MM-DD)': '2026-10-25',
      'Weightage (%)': 35,
      'Order': 3,
    },
    {
      'Project Title': '63 - AI Software Development & Code Intelligence Suite',
      'Milestone Title': 'M1: Git AST Parser & Diff Extractor',
      'Description': 'Parse git unified diffs and token-level AST representations for TypeScript & Python.',
      'Deadline (YYYY-MM-DD)': '2026-09-12',
      'Weightage (%)': 30,
      'Order': 1,
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleMilestones);
  ws['!cols'] = [
    { wch: 42 }, // Project Title
    { wch: 38 }, // Milestone Title
    { wch: 60 }, // Description
    { wch: 22 }, // Deadline
    { wch: 15 }, // Weightage
    { wch: 10 }, // Order
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Milestones');
  XLSX.writeFile(wb, 'Project_Milestones_Template.xlsx');
}

/**
 * Parses an Excel file for Teams & Projects supporting the exact structure
 */
export async function parseTeamsProjectsExcel(file: File): Promise<ExcelImportResult<{ team: Team; project?: Project }>> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

        const items: Array<{ team: Team; project?: Project }> = [];
        const errors: Array<{ row: number; column?: string; message: string }> = [];
        const warnings: Array<{ row: number; message: string }> = [];

        if (rawRows.length === 0) {
          errors.push({ row: 1, message: 'The uploaded Excel file contains no data rows.' });
          return resolve({ success: false, importedCount: 0, items: [], errors, warnings });
        }

        const orgName = 'KRMU-AI-CLUB-2026';

        rawRows.forEach((row, index) => {
          const rowNum = index + 2; // Header is row 1
          
          const teamName = getFuzzyValue(row, ['Team Name', 'team_name', 'Team']).trim();
          const timestamp = getFuzzyValue(row, ['Timestamp', 'Date', 'Time']).trim() || new Date().toISOString();
          const projectRaw = getFuzzyValue(row, ['Select Project', 'Project', 'Assigned Project Title', 'Project Title']).trim();
          const projectApproach = getFuzzyValue(row, [
            'Brief Project Approach',
            'Why your team select',
            'Approach',
            'Project Description',
            'Description',
          ]).trim();
          const facultyMentor = getFuzzyValue(row, [
            'Preferred Faculty Mentor',
            'Faculty Mentor',
            'Mentor',
          ]).trim();

          if (!teamName) {
            errors.push({ row: rowNum, column: 'Team Name', message: 'Team Name is missing.' });
            return;
          }

          // Generate Unique Team ID (e.g. KRMU-2026-T001-soleristicai)
          const sanitizedSlug = teamName
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '') || `team-${index + 1}`;
          
          const teamUniqueId = `KRMU-2026-T${String(index + 1).padStart(3, '0')}-${sanitizedSlug}`;
          const repoName = `${sanitizedSlug}-project`;
          const gitRepoUrl = `https://github.com/${orgName}/${repoName}`;

          // Parse Members 1 through 5
          const members: TeamMember[] = [];

          // Member 1
          const m1Name = getFuzzyValue(row, ['Full Name', 'Member 1 Name', 'Student 1 Name', 'Member 1']);
          if (m1Name && !m1Name.toLowerCase().includes('leave blank')) {
            const m1Roll = getFuzzyValue(row, ['University Roll Number', 'Roll Number', 'Student ID 1', 'Roll No']);
            const m1Email = getFuzzyValue(row, ['University Email', 'Email 1', 'Email', 'Student Email']);
            const m1Phone = getFuzzyValue(row, ['Phone Number', 'Phone 1', 'Contact Number']);
            const m1Course = getFuzzyValue(row, ['Course', 'Course 1', 'Branch']);
            const m1Section = getFuzzyValue(row, ['Section', 'Section 1', 'Sec']);

            members.push({
              id: `mem-${teamUniqueId}-1`,
              name: m1Name,
              studentId: m1Roll,
              rollNumber: m1Roll,
              email: m1Email || `${m1Roll || sanitizedSlug}@krmu.edu.in`,
              phone: m1Phone,
              course: m1Course,
              section: m1Section,
              role: 'Team Lead',
            });
          }

          // Member 2
          const m2Name = getFuzzyValue(row, ['Full Name (Leave blank if not applicable)', 'Full Name 2', 'Member 2 Name', 'Student 2 Name']);
          if (m2Name && !m2Name.toLowerCase().includes('leave blank')) {
            const m2Roll = getFuzzyValue(row, ['University Roll Number 2', 'Roll Number 2', 'Student ID 2']);
            const m2Email = getFuzzyValue(row, ['University Email 2', 'Email 2']);
            const m2Phone = getFuzzyValue(row, ['Phone Number 2', 'Phone 2']);
            const m2Course = getFuzzyValue(row, ['Course 2']);
            const m2Section = getFuzzyValue(row, ['Section 2']);

            members.push({
              id: `mem-${teamUniqueId}-2`,
              name: m2Name,
              studentId: m2Roll,
              rollNumber: m2Roll,
              email: m2Email || `${m2Roll || 'm2'}@krmu.edu.in`,
              phone: m2Phone,
              course: m2Course || members[0]?.course,
              section: m2Section || members[0]?.section,
              role: 'Developer / Core Member',
            });
          }

          // Member 3
          const m3Name = getFuzzyValue(row, ['Full Name (Leave blank if not applicable) 2', 'Full Name 3', 'Member 3 Name', 'Student 3 Name']);
          if (m3Name && !m3Name.toLowerCase().includes('leave blank')) {
            const m3Roll = getFuzzyValue(row, ['University Roll Number 3', 'Roll Number 3', 'Student ID 3']);
            const m3Email = getFuzzyValue(row, ['University Email 3', 'Email 3']);
            const m3Phone = getFuzzyValue(row, ['Phone Number 3', 'Phone 3']);
            const m3Course = getFuzzyValue(row, ['Course 3']);
            const m3Section = getFuzzyValue(row, ['Section 3']);

            members.push({
              id: `mem-${teamUniqueId}-3`,
              name: m3Name,
              studentId: m3Roll,
              rollNumber: m3Roll,
              email: m3Email || `${m3Roll || 'm3'}@krmu.edu.in`,
              phone: m3Phone,
              course: m3Course || members[0]?.course,
              section: m3Section || members[0]?.section,
              role: 'Developer / Core Member',
            });
          }

          // Member 4
          const m4Name = getFuzzyValue(row, ['Full Name (Leave blank if not applicable) 3', 'Full Name 4', 'Member 4 Name', 'Student 4 Name']);
          if (m4Name && !m4Name.toLowerCase().includes('leave blank')) {
            const m4Roll = getFuzzyValue(row, ['University Roll Number 4', 'Roll Number 4', 'Student ID 4']);
            const m4Email = getFuzzyValue(row, ['University Email 4', 'Email 4']);
            const m4Phone = getFuzzyValue(row, ['Phone Number 4', 'Phone 4']);
            const m4Course = getFuzzyValue(row, ['Course 4']);
            const m4Section = getFuzzyValue(row, ['Section 4']);

            members.push({
              id: `mem-${teamUniqueId}-4`,
              name: m4Name,
              studentId: m4Roll,
              rollNumber: m4Roll,
              email: m4Email || `${m4Roll || 'm4'}@krmu.edu.in`,
              phone: m4Phone,
              course: m4Course || members[0]?.course,
              section: m4Section || members[0]?.section,
              role: 'Developer / Core Member',
            });
          }

          // Member 5
          const m5Name = getFuzzyValue(row, ['Full Name (Leave blank if not applicable) 4', 'Full Name 5', 'Member 5 Name', 'Student 5 Name']);
          if (m5Name && !m5Name.toLowerCase().includes('leave blank')) {
            const m5Roll = getFuzzyValue(row, ['University Roll Number 5', 'Roll Number 5', 'Student ID 5']);
            const m5Email = getFuzzyValue(row, ['University Email 5', 'Email 5']);
            const m5Phone = getFuzzyValue(row, ['Phone Number 5', 'Phone 5']);
            const m5Course = getFuzzyValue(row, ['Course 5']);
            const m5Section = getFuzzyValue(row, ['Section 5']);

            members.push({
              id: `mem-${teamUniqueId}-5`,
              name: m5Name,
              studentId: m5Roll,
              rollNumber: m5Roll,
              email: m5Email || `${m5Roll || 'm5'}@krmu.edu.in`,
              phone: m5Phone,
              course: m5Course || members[0]?.course,
              section: m5Section || members[0]?.section,
              role: 'Developer / Core Member',
            });
          }

          if (members.length === 0) {
            warnings.push({ row: rowNum, message: `Team "${teamName}" imported without explicit student members.` });
          }

          // Project Generation
          const projectTitle = projectRaw || `${teamName} Capstone Project`;
          const projectId = `proj-${sanitizedSlug}`;

          const project: Project = {
            id: projectId,
            title: projectTitle,
            description: projectApproach || `Capstone project for team ${teamName}`,
            track: members[0]?.course || 'Computer Science & AI',
            techStack: ['Python', 'TypeScript', 'Git', 'AI/ML'],
            milestones: [
              {
                id: `ms-${projectId}-1`,
                projectId,
                title: 'M1: Problem Formulation & Architecture Design',
                description: projectApproach || 'System requirements, data flow diagram, and initial repository scaffolding.',
                deadline: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
                weightage: 30,
                status: 'in_progress',
                order: 1,
              },
              {
                id: `ms-${projectId}-2`,
                projectId,
                title: 'M2: Core Algorithm Implementation & Model Evaluation',
                description: 'Core logic implementation, unit tests, and performance benchmark against rubric.',
                deadline: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
                weightage: 35,
                status: 'not_started',
                order: 2,
              },
              {
                id: `ms-${projectId}-3`,
                projectId,
                title: 'M3: Final Deployment, Documentation & Live Demo',
                description: 'End-to-end integration, API endpoints, user manual, and live presentation.',
                deadline: new Date(Date.now() + 45 * 86400000).toISOString().split('T')[0],
                weightage: 35,
                status: 'not_started',
                order: 3,
              },
            ],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          const securedMembers = ensureMemberCredentials(members);

          const team: Team = {
            id: teamUniqueId,
            name: teamName,
            assignedProjectId: projectId,
            projectApproach: projectApproach || undefined,
            preferredFacultyMentor: facultyMentor || undefined,
            timestamp,
            members: securedMembers,
            gitRepoUrl: '',
            gitRepoName: repoName,
            gitOrg: orgName,
            gitBranch: 'main',
            repoCreatedInGithub: false,
            repoStatus: 'pending_token_sync',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            totalCommits: 0,
            avgEvaluationScore: 0,
          };

          items.push({ team, project });
        });

        resolve({
          success: errors.length === 0,
          importedCount: items.length,
          items,
          errors,
          warnings,
        });
      } catch (err: any) {
        reject(err);
      }
    };

    reader.onerror = () => {
      reject(new Error('Failed to read uploaded Excel file.'));
    };

    reader.readAsArrayBuffer(file);
  });
}

/**
 * Parses an Excel file for Milestones
 */
export async function parseMilestonesExcel(
  file: File,
  existingProjects: Project[]
): Promise<ExcelImportResult<Milestone & { projectTitleRef?: string }>> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

        const items: Array<Milestone & { projectTitleRef?: string }> = [];
        const errors: Array<{ row: number; column?: string; message: string }> = [];
        const warnings: Array<{ row: number; message: string }> = [];

        if (rawRows.length === 0) {
          errors.push({ row: 1, message: 'The uploaded Excel file contains no milestone records.' });
          return resolve({ success: false, importedCount: 0, items: [], errors, warnings });
        }

        rawRows.forEach((row, index) => {
          const rowNum = index + 2;
          const projectTitleOrId = getFuzzyValue(row, ['Project Title', 'Select Project', 'Project', 'Project ID']).trim();
          const milestoneTitle = getFuzzyValue(row, ['Milestone Title', 'Milestone', 'Title', 'milestone_title']).trim();
          const description = getFuzzyValue(row, ['Description', 'Milestone Description', 'Approach']).trim();
          let deadline = getFuzzyValue(row, ['Deadline (YYYY-MM-DD)', 'Deadline', 'Due Date']).trim();
          const weightageRaw = Number(getFuzzyValue(row, ['Weightage (%)', 'Weightage', 'Weight']) || 30);
          const orderRaw = Number(getFuzzyValue(row, ['Order', 'Seq']) || index + 1);

          if (!milestoneTitle) {
            errors.push({ row: rowNum, column: 'Milestone Title', message: 'Milestone Title is mandatory.' });
            return;
          }

          // Format deadline if numeric date serial from Excel
          if (typeof deadline === 'number' || (!isNaN(Number(deadline)) && Number(deadline) > 30000)) {
            const excelDate = new Date((Number(deadline) - (25567 + 2)) * 86400 * 1000);
            deadline = excelDate.toISOString().split('T')[0];
          } else if (!deadline) {
            const defaultDate = new Date();
            defaultDate.setDate(defaultDate.getDate() + 14);
            deadline = defaultDate.toISOString().split('T')[0];
            warnings.push({ row: rowNum, message: `No deadline provided for "${milestoneTitle}". Defaulted to 14 days from today.` });
          }

          // Match project ID from existing projects by title or id
          let matchedProjectId = '';
          if (projectTitleOrId) {
            const found = existingProjects.find(
              (p) =>
                p.id.toLowerCase() === projectTitleOrId.toLowerCase() ||
                p.title.toLowerCase().includes(projectTitleOrId.toLowerCase()) ||
                projectTitleOrId.toLowerCase().includes(p.title.toLowerCase())
            );
            if (found) {
              matchedProjectId = found.id;
            } else {
              warnings.push({
                row: rowNum,
                message: `Project "${projectTitleOrId}" was not found in active projects list. It will need to be assigned manually.`,
              });
            }
          } else if (existingProjects.length > 0) {
            matchedProjectId = existingProjects[0].id;
            warnings.push({
              row: rowNum,
              message: `No project specified; defaulted to "${existingProjects[0].title}".`,
            });
          }

          const milestone: Milestone & { projectTitleRef?: string } = {
            id: `ms-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            projectId: matchedProjectId,
            projectTitleRef: projectTitleOrId,
            title: milestoneTitle,
            description: description || 'Deliverable milestone',
            deadline,
            weightage: isNaN(weightageRaw) ? 30 : weightageRaw,
            status: 'not_started',
            order: isNaN(orderRaw) ? index + 1 : orderRaw,
          };

          items.push(milestone);
        });

        resolve({
          success: errors.length === 0,
          importedCount: items.length,
          items,
          errors,
          warnings,
        });
      } catch (err: any) {
        reject(err);
      }
    };

    reader.onerror = () => {
      reject(new Error('Failed to read uploaded Excel file.'));
    };

    reader.readAsArrayBuffer(file);
  });
}
