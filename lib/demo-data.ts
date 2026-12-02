export interface Project {
  id: string;
  name: string;
  key: string;
  environment: 'Production' | 'Staging' | 'Development' | 'QA-Live';
  totalTests: number;
  passedTests: number;
  failedTests: number;
  passRate: number;
  status: 'Healthy' | 'Needs Review' | 'Critical Issues' | 'In Progress';
  lastRun: string;
}

export interface Activity {
  id: string;
  user: string;
  avatar: string;
  action: string;
  target: string;
  time: string;
  type: 'test-case' | 'bug' | 'regression' | 'api' | 'requirement';
}

export interface TestCase {
  id: string;
  title: string;
  module: string;
  priority: 'High' | 'Medium' | 'Low' | 'Critical';
  type: 'Functional' | 'Integration' | 'Security' | 'UI/UX' | 'Performance';
  status: 'Passed' | 'Failed' | 'Pending' | 'Draft';
  stepsCount: number;
  lastUpdated: string;
}

export interface BugItem {
  id: string;
  title: string;
  project: string;
  severity: 'Critical' | 'Major' | 'Minor' | 'Trivial';
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  status: 'Open' | 'In Triage' | 'Investigating' | 'Resolved';
  reporter: string;
  detectedAt: string;
}

export interface ApiTestEndpoint {
  id: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  endpoint: string;
  description: string;
  statusCode: number;
  latencyMs: number;
  lastChecked: string;
  status: 'Healthy' | 'Degraded' | 'Failing';
}

export interface AutomationRun {
  id: string;
  suiteName: string;
  framework: 'Playwright' | 'Cypress' | 'Selenium' | 'Jest';
  branch: string;
  trigger: 'Push to main' | 'Nightly Cron' | 'PR #142' | 'Manual';
  duration: string;
  totalSpecs: number;
  passedSpecs: number;
  failedSpecs: number;
  status: 'Success' | 'Failed' | 'Running';
  executedAt: string;
}

export const DEMO_PROJECTS: Project[] = [
  {
    id: 'proj-1',
    name: 'Enterprise Checkout & Payments',
    key: 'PAY-HUB',
    environment: 'Staging',
    totalTests: 428,
    passedTests: 412,
    failedTests: 16,
    passRate: 96.2,
    status: 'Healthy',
    lastRun: '12 mins ago',
  },
  {
    id: 'proj-2',
    name: 'Customer Authentication & SSO',
    key: 'AUTH-V2',
    environment: 'QA-Live',
    totalTests: 284,
    passedTests: 258,
    failedTests: 26,
    passRate: 90.8,
    status: 'Needs Review',
    lastRun: '45 mins ago',
  },
  {
    id: 'proj-3',
    name: 'Inventory Sync & Warehouse API',
    key: 'INV-SYNC',
    environment: 'Development',
    totalTests: 310,
    passedTests: 298,
    failedTests: 12,
    passRate: 96.1,
    status: 'Healthy',
    lastRun: '2 hours ago',
  },
  {
    id: 'proj-4',
    name: 'Mobile App Gateway v3.4',
    key: 'MOB-GW',
    environment: 'Staging',
    totalTests: 196,
    passedTests: 162,
    failedTests: 34,
    passRate: 82.6,
    status: 'Critical Issues',
    lastRun: '4 hours ago',
  },
  {
    id: 'proj-5',
    name: 'Analytics & Reporting Microservice',
    key: 'ANLY-SVC',
    environment: 'Production',
    totalTests: 262,
    passedTests: 260,
    failedTests: 2,
    passRate: 99.2,
    status: 'Healthy',
    lastRun: '1 day ago',
  },
];

export const DEMO_ACTIVITIES: Activity[] = [
  {
    id: 'act-1',
    user: 'Alex Rivera (Lead QA)',
    avatar: 'AR',
    action: 'Generated 18 regression test cases for',
    target: 'Stripe 3DS Payment Flow',
    time: '14 minutes ago',
    type: 'test-case',
  },
  {
    id: 'act-2',
    user: 'Sarah Chen (SDET)',
    avatar: 'SC',
    action: 'Logged Critical Defect #BUG-892 on',
    target: 'OAuth Token Refresh Race Condition',
    time: '38 minutes ago',
    type: 'bug',
  },
  {
    id: 'act-3',
    user: 'Marcus Vance (QA Automation)',
    avatar: 'MV',
    action: 'Completed Playwright E2E Suite for',
    target: 'Order Confirmation Pipeline',
    time: '1 hour ago',
    type: 'regression',
  },
  {
    id: 'act-4',
    user: 'Elena Rostova (QA Analyst)',
    avatar: 'ER',
    action: 'Parsed PRD & Acceptance Criteria for',
    target: 'Multi-Currency Settlement Engine',
    time: '3 hours ago',
    type: 'requirement',
  },
  {
    id: 'act-5',
    user: 'System Webhook',
    avatar: 'SYS',
    action: 'Executed Automated Health Probe for',
    target: '24 Core REST Endpoints',
    time: '5 hours ago',
    type: 'api',
  },
];

export const DEMO_METRICS = {
  totalProjects: {
    value: '12',
    change: '+2 this month',
    trend: 'up',
    activeCount: 9,
    stagingCount: 3,
  },
  totalTestCases: {
    value: '1,480',
    change: '+142 new tests',
    trend: 'up',
    automatedCount: '1,120 (75.6%)',
    manualCount: '360 (24.4%)',
  },
  totalBugs: {
    value: '28',
    change: '-9 resolved this week',
    trend: 'down',
    critical: 4,
    high: 9,
    medium: 15,
  },
  testCoverage: {
    value: '87.4%',
    change: '+3.8% vs last sprint',
    trend: 'up',
    target: '90%',
    testedEndpoints: 142,
  },
};

export const DEMO_TEST_CASES: TestCase[] = [
  {
    id: 'TC-101',
    title: 'Verify session timeout after 15 minutes of user inactivity',
    module: 'Authentication',
    priority: 'High',
    type: 'Security',
    status: 'Passed',
    stepsCount: 5,
    lastUpdated: 'Today, 14:20',
  },
  {
    id: 'TC-102',
    title: 'Validate checkout flow with expired credit card payment intent',
    module: 'Billing',
    priority: 'Critical',
    type: 'Functional',
    status: 'Failed',
    stepsCount: 7,
    lastUpdated: 'Today, 11:45',
  },
  {
    id: 'TC-103',
    title: 'Ensure API responds with 429 when rate limit of 100 req/min exceeded',
    module: 'API Gateway',
    priority: 'Medium',
    type: 'Performance',
    status: 'Passed',
    stepsCount: 4,
    lastUpdated: 'Yesterday',
  },
  {
    id: 'TC-104',
    title: 'Test responsive navigation menu collapse on viewport <= 768px',
    module: 'UI / Layout',
    priority: 'Low',
    type: 'UI/UX',
    status: 'Passed',
    stepsCount: 3,
    lastUpdated: 'Yesterday',
  },
  {
    id: 'TC-105',
    title: 'Verify idempotency key prevents duplicate transaction creation',
    module: 'Payments',
    priority: 'Critical',
    type: 'Integration',
    status: 'Pending',
    stepsCount: 6,
    lastUpdated: '2 days ago',
  },
];

export const DEMO_BUGS: BugItem[] = [
  {
    id: 'BUG-401',
    title: 'OAuth redirection loops indefinitely when cookies are disabled in browser',
    project: 'Customer Authentication & SSO',
    severity: 'Critical',
    priority: 'P1',
    status: 'Investigating',
    reporter: 'Sarah Chen',
    detectedAt: '2 hours ago',
  },
  {
    id: 'BUG-402',
    title: 'Currency dropdown renders duplicate EUR entries on country switch',
    project: 'Enterprise Checkout & Payments',
    severity: 'Minor',
    priority: 'P3',
    status: 'In Triage',
    reporter: 'Alex Rivera',
    detectedAt: 'Yesterday',
  },
  {
    id: 'BUG-403',
    title: 'Webhook payload signature verification fails with HMAC-SHA256 timestamp offset',
    project: 'Inventory Sync & Warehouse API',
    severity: 'Major',
    priority: 'P2',
    status: 'Open',
    reporter: 'Marcus Vance',
    detectedAt: '3 days ago',
  },
  {
    id: 'BUG-404',
    title: 'Export test reports to CSV truncates multibyte UTF-8 characters',
    project: 'Analytics & Reporting Microservice',
    severity: 'Minor',
    priority: 'P4',
    status: 'Resolved',
    reporter: 'Elena Rostova',
    detectedAt: '4 days ago',
  },
];

export const DEMO_API_ENDPOINTS: ApiTestEndpoint[] = [
  {
    id: 'api-1',
    method: 'POST',
    endpoint: '/api/v1/auth/tokens',
    description: 'Exchange client credentials for OAuth bearer token',
    statusCode: 200,
    latencyMs: 84,
    lastChecked: '2 mins ago',
    status: 'Healthy',
  },
  {
    id: 'api-2',
    method: 'POST',
    endpoint: '/api/v2/payments/charge',
    description: 'Process card payment authorization and capture',
    statusCode: 201,
    latencyMs: 312,
    lastChecked: '5 mins ago',
    status: 'Healthy',
  },
  {
    id: 'api-3',
    method: 'GET',
    endpoint: '/api/v1/inventory/skus/bulk',
    description: 'Bulk fetch warehouse stock levels with pagination',
    statusCode: 504,
    latencyMs: 4120,
    lastChecked: '12 mins ago',
    status: 'Failing',
  },
  {
    id: 'api-4',
    method: 'DELETE',
    endpoint: '/api/v1/users/{id}/sessions',
    description: 'Revoke active user sessions across all devices',
    statusCode: 204,
    latencyMs: 110,
    lastChecked: '18 mins ago',
    status: 'Healthy',
  },
];

export const DEMO_AUTOMATION_RUNS: AutomationRun[] = [
  {
    id: 'run-882',
    suiteName: 'Full End-to-End User Journey',
    framework: 'Playwright',
    branch: 'main',
    trigger: 'Nightly Cron',
    duration: '6m 42s',
    totalSpecs: 94,
    passedSpecs: 92,
    failedSpecs: 2,
    status: 'Failed',
    executedAt: '03:00 AM Today',
  },
  {
    id: 'run-881',
    suiteName: 'Core API Smoke & Contract Tests',
    framework: 'Jest',
    branch: 'release/v2.4',
    trigger: 'Push to main',
    duration: '1m 18s',
    totalSpecs: 148,
    passedSpecs: 148,
    failedSpecs: 0,
    status: 'Success',
    executedAt: '08:45 AM Today',
  },
  {
    id: 'run-880',
    suiteName: 'Regression Web UI Components',
    framework: 'Cypress',
    branch: 'feat/checkout-redesign',
    trigger: 'PR #142',
    duration: '4m 05s',
    totalSpecs: 56,
    passedSpecs: 56,
    failedSpecs: 0,
    status: 'Success',
    executedAt: 'Yesterday',
  },
];

