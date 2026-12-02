'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { GeneratedTestCase, GeneratedBugReport } from './ai-agent';

export interface ProjectItem {
  id: string;
  name: string;
  key: string;
  environment: string;
  testCount: number;
  passCount: number;
  status: 'Healthy' | 'Needs Review' | 'Active';
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  action: string;
  target: string;
  timestamp: string;
  type: 'test-case' | 'bug' | 'project' | 'requirement';
}

const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: 'proj-shop',
    name: 'E-Commerce Storefront',
    key: 'SHOP',
    environment: 'Staging',
    testCount: 14,
    passCount: 12,
    status: 'Active',
    createdAt: '10:00 AM',
  },
  {
    id: 'proj-pay',
    name: 'Payments Microservice',
    key: 'PAY',
    environment: 'Production',
    testCount: 8,
    passCount: 7,
    status: 'Active',
    createdAt: '11:30 AM',
  },
  {
    id: 'proj-auth',
    name: 'Customer SSO & Identity',
    key: 'AUTH',
    environment: 'Staging',
    testCount: 6,
    passCount: 6,
    status: 'Active',
    createdAt: '12:15 PM',
  },
];

interface QAContextType {
  projects: ProjectItem[];
  selectedProjectId: string;
  activeProject: ProjectItem | null;
  setSelectedProjectId: (id: string) => void;
  filteredTestCases: GeneratedTestCase[];
  filteredBugs: GeneratedBugReport[];
  testCases: GeneratedTestCase[];
  bugs: GeneratedBugReport[];
  activities: ActivityItem[];
  isCreateProjectOpen: boolean;
  setIsCreateProjectOpen: (open: boolean) => void;
  addProject: (name: string, key: string, environment: string) => ProjectItem;
  addTestCases: (newCases: GeneratedTestCase[], requirementSource?: string) => void;
  updateTestCaseStatus: (id: string, status: 'Passed' | 'Failed' | 'Pending') => void;
  addBugReport: (bug: GeneratedBugReport) => void;
  clearAllData: () => void;
}

const QAContext = createContext<QAContextType | undefined>(undefined);

export const QAProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [projects, setProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [testCases, setTestCases] = useState<GeneratedTestCase[]>([]);
  const [bugs, setBugs] = useState<GeneratedBugReport[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const storedProj = localStorage.getItem('qa_projects');
      const storedTC = localStorage.getItem('qa_test_cases');
      const storedBugs = localStorage.getItem('qa_bugs');
      const storedAct = localStorage.getItem('qa_activities');
      const storedActive = localStorage.getItem('qa_active_project');

      if (storedProj) {
        const parsed = JSON.parse(storedProj);
        setProjects(Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_PROJECTS);
      } else {
        setProjects(DEFAULT_PROJECTS);
      }

      if (storedTC) setTestCases(JSON.parse(storedTC));
      if (storedBugs) setBugs(JSON.parse(storedBugs));
      if (storedAct) setActivities(JSON.parse(storedAct));
      if (storedActive) setSelectedProjectId(storedActive);
    } catch {
      setProjects(DEFAULT_PROJECTS);
    }
    setLoaded(true);
  }, []);

  // Save to localStorage
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem('qa_projects', JSON.stringify(projects));
      localStorage.setItem('qa_test_cases', JSON.stringify(testCases));
      localStorage.setItem('qa_bugs', JSON.stringify(bugs));
      localStorage.setItem('qa_activities', JSON.stringify(activities));
      localStorage.setItem('qa_active_project', selectedProjectId);
    } catch {
      // Storage unavailable
    }
  }, [projects, testCases, bugs, activities, selectedProjectId, loaded]);

  const activeProject =
    selectedProjectId === 'all'
      ? null
      : projects.find((p) => p.id === selectedProjectId) || null;

  const filteredTestCases =
    selectedProjectId === 'all'
      ? testCases
      : testCases.filter((tc) => {
          if (tc.projectId) return tc.projectId === selectedProjectId;
          if (activeProject && tc.projectKey && tc.projectKey.toUpperCase() === activeProject.key.toUpperCase()) return true;
          return false;
        });

  const filteredBugs =
    selectedProjectId === 'all'
      ? bugs
      : bugs.filter((b) => {
          if (b.projectId) return b.projectId === selectedProjectId;
          if (activeProject && b.projectKey && b.projectKey.toUpperCase() === activeProject.key.toUpperCase()) return true;
          if (activeProject && b.project && b.project.toLowerCase().includes(activeProject.name.toLowerCase())) return true;
          return false;
        });

  const addProject = (name: string, key: string, environment: string): ProjectItem => {
    const newProj: ProjectItem = {
      id: `proj-${Date.now()}`,
      name,
      key: key.trim().toUpperCase() || 'QA',
      environment,
      testCount: 0,
      passCount: 0,
      status: 'Active',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setProjects((prev) => [newProj, ...prev]);
    setSelectedProjectId(newProj.id); // Automatically switch to the newly created project workspace!

    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        action: 'Created and switched to project workspace',
        target: `[${newProj.key}] ${name}`,
        timestamp: 'Just now',
        type: 'project',
      },
      ...prev,
    ]);

    return newProj;
  };

  const addTestCases = (newCases: GeneratedTestCase[], requirementSource?: string) => {
    const currentActive = selectedProjectId === 'all' ? (projects[0] || null) : activeProject;
    const taggedCases: GeneratedTestCase[] = newCases.map((tc) => ({
      ...tc,
      projectId: tc.projectId || currentActive?.id,
      projectKey: tc.projectKey || currentActive?.key || 'QA',
      projectName: tc.projectName || currentActive?.name || 'General Project',
    }));

    setTestCases((prev) => [...taggedCases, ...prev]);
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        action: `Generated ${newCases.length} test cases from requirement${currentActive ? ` for [${currentActive.key}]` : ''}`,
        target: requirementSource ? requirementSource.slice(0, 40) + '...' : (currentActive?.name || 'User Requirement'),
        timestamp: 'Just now',
        type: 'test-case',
      },
      ...prev,
    ]);
  };

  const updateTestCaseStatus = (id: string, status: 'Passed' | 'Failed' | 'Pending') => {
    setTestCases((prev) =>
      prev.map((tc) => (tc.id === id ? { ...tc, status } : tc))
    );
  };

  const addBugReport = (bug: GeneratedBugReport) => {
    const currentActive = selectedProjectId === 'all' ? (projects[0] || null) : activeProject;
    const taggedBug: GeneratedBugReport = {
      ...bug,
      projectId: bug.projectId || currentActive?.id,
      projectKey: bug.projectKey || currentActive?.key || 'QA',
      project: bug.project || currentActive?.name || 'General Project',
    };

    setBugs((prev) => [taggedBug, ...prev]);
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        action: `Logged bug report ${taggedBug.id}${currentActive ? ` in [${currentActive.key}]` : ''}`,
        target: taggedBug.title,
        timestamp: 'Just now',
        type: 'bug',
      },
      ...prev,
    ]);
  };

  const clearAllData = () => {
    setProjects(DEFAULT_PROJECTS);
    setSelectedProjectId('all');
    setTestCases([]);
    setBugs([]);
    setActivities([]);
    try {
      localStorage.removeItem('qa_projects');
      localStorage.removeItem('qa_test_cases');
      localStorage.removeItem('qa_bugs');
      localStorage.removeItem('qa_activities');
      localStorage.removeItem('qa_active_project');
    } catch {
      // Ignore
    }
  };

  return (
    <QAContext.Provider
      value={{
        projects,
        selectedProjectId,
        activeProject,
        setSelectedProjectId,
        filteredTestCases,
        filteredBugs,
        testCases,
        bugs,
        activities,
        isCreateProjectOpen,
        setIsCreateProjectOpen,
        addProject,
        addTestCases,
        updateTestCaseStatus,
        addBugReport,
        clearAllData,
      }}
    >
      {children}
    </QAContext.Provider>
  );
};

export const useQA = () => {
  const context = useContext(QAContext);
  if (!context) {
    throw new Error('useQA must be used within QAProvider');
  }
  return context;
};

