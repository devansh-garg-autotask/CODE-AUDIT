import { Team, TeamMember, Project } from '../types';

/**
 * Generates a unique, secure password for an individual student.
 * Examples: KRMU@8392, Code#4190, Dev$7251, Audit!9182, Cyber%3819
 */
export function generateStudentPassword(seed?: string, indexOffset: number = 0): string {
  const prefixes = [
    'KRMU', 'Code', 'Dev', 'Git', 'Tech', 'AiLab', 'Audit', 'Next', 
    'Cyber', 'Algo', 'Byte', 'Stack', 'Cloud', 'Apex', 'Nova', 'Pulse', 
    'Sync', 'Forge', 'Echo', 'Vortex', 'Prime', 'Spark', 'Vector', 'Pixel'
  ];
  const symbols = ['@', '#', '!', '$', '%'];
  
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const symbol = symbols[Math.floor(Math.random() * symbols.length)];
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  
  return `${prefix}${symbol}${randomNum}`;
}

/**
 * Normalizes roll number into a standard username string
 */
export function normalizeRollNumberUsername(rollNumber?: string, studentId?: string, fallbackIndex: number = 1): string {
  const cleaned = (rollNumber || studentId || '').trim();
  if (cleaned) {
    return cleaned;
  }
  // Generate a standard university roll number format if blank (e.g. 24012011001)
  const year = '24';
  const branchCode = '01201';
  const studentNum = String(1000 + fallbackIndex).padStart(4, '0');
  return `${year}${branchCode}${studentNum}`;
}

/**
 * Ensures all team members have valid Roll Numbers as usernames and unique, individual passwords
 */
export function ensureMemberCredentials(members: TeamMember[]): TeamMember[] {
  const assignedPasswords = new Set<string>();

  return members.map((member, index) => {
    const rawRoll = member.rollNumber?.trim() || member.studentId?.trim() || '';
    const rollNumber = rawRoll || normalizeRollNumberUsername(undefined, undefined, index + 1);
    
    // Ensure every single student receives a unique, distinct password
    let password = member.password && member.password.trim() ? member.password.trim() : '';
    if (!password || assignedPasswords.has(password)) {
      let attempts = 0;
      do {
        password = generateStudentPassword(member.name || rollNumber, index + attempts);
        attempts++;
      } while (assignedPasswords.has(password) && attempts < 50);
    }
    assignedPasswords.add(password);

    const rawPhone = member.phone?.trim() || '';
    const email = member.email && member.email.trim()
      ? member.email.trim()
      : `${rollNumber.toLowerCase()}@krmu.edu.in`;

    return {
      ...member,
      id: member.id || `mem-${Date.now()}-${index + 1}-${Math.random().toString(36).substring(2, 7)}`,
      rollNumber,
      studentId: rollNumber,
      password,
      email,
      phone: rawPhone,
    };
  });
}

export interface StudentCredentialRecord {
  memberId: string;
  studentName: string;
  username: string; // University Roll Number
  password: string;
  teamId: string;
  teamName: string;
  projectId?: string;
  projectTitle?: string;
  rollNumber: string;
  email: string;
  phone?: string;
  course?: string;
  section?: string;
  role?: string;
}

/**
 * Extracts a flattened list of all student credentials across all teams
 */
export function getAllStudentCredentials(teams: Team[] = [], projects: Project[] = []): StudentCredentialRecord[] {
  const records: StudentCredentialRecord[] = [];
  const projectMap = new Map<string, Project>();
  (projects || []).forEach((p) => {
    if (p && p.id) {
      projectMap.set(p.id, p);
    }
  });

  const usedPasswords = new Set<string>();

  (teams || []).forEach((team) => {
    if (!team) return;
    const project = team.assignedProjectId ? projectMap.get(team.assignedProjectId) : undefined;
    (team.members || []).forEach((m, idx) => {
      if (!m) return;
      const rollNumber = m.rollNumber?.trim() || m.studentId?.trim() || normalizeRollNumberUsername(undefined, undefined, idx + 1);
      const username = rollNumber; // Username is University Roll Number
      
      let password = m.password && m.password.trim() ? m.password.trim() : '';
      if (!password) {
        let attempts = 0;
        do {
          password = generateStudentPassword(m.name || rollNumber, idx + attempts);
          attempts++;
        } while (usedPasswords.has(password) && attempts < 50);
      }
      usedPasswords.add(password);

      records.push({
        memberId: m.id,
        studentName: m.name || 'Unnamed Student',
        username,
        password,
        teamId: team.id,
        teamName: team.name || 'Unnamed Team',
        projectId: team.assignedProjectId,
        projectTitle: project?.title || 'Capstone Project',
        rollNumber,
        email: m.email || `${rollNumber}@krmu.edu.in`,
        phone: m.phone || '',
        course: m.course || 'B-Tech CS FSD',
        section: m.section || 'A',
        role: m.role || 'Team Member',
      });
    });
  });

  return records;
}

/**
 * Exports student credentials to a clean downloadable CSV
 */
export function exportCredentialsCSV(teams: Team[] = [], projects: Project[] = []): void {
  const credentials = getAllStudentCredentials(teams, projects);
  if (credentials.length === 0) {
    alert('No student credentials found to export.');
    return;
  }

  const headers = [
    'Student Name',
    'Username (Roll Number)',
    'Generated Password',
    'Team Name',
    'Team ID',
    'University Roll Number',
    'Email Address',
    'Phone Number',
    'Course',
    'Section',
    'Role in Team',
    'Assigned Project',
  ];

  const csvRows = [headers.join(',')];

  (credentials || []).forEach((c) => {
    const row = [
      `"${c.studentName.replace(/"/g, '""')}"`,
      `"${c.username.replace(/"/g, '""')}"`,
      `"${c.password.replace(/"/g, '""')}"`,
      `"${c.teamName.replace(/"/g, '""')}"`,
      `"${c.teamId.replace(/"/g, '""')}"`,
      `"${c.rollNumber.replace(/"/g, '""')}"`,
      `"${c.email.replace(/"/g, '""')}"`,
      `"${(c.phone || '').replace(/"/g, '""')}"`,
      `"${(c.course || '').replace(/"/g, '""')}"`,
      `"${(c.section || '').replace(/"/g, '""')}"`,
      `"${(c.role || '').replace(/"/g, '""')}"`,
      `"${(c.projectTitle || '').replace(/"/g, '""')}"`,
    ];
    csvRows.push(row.join(','));
  });

  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Student_Login_Credentials_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
