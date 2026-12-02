export interface GeneratedTestCase {
  id: string;
  title: string;
  module: string;
  projectId?: string;
  projectKey?: string;
  projectName?: string;
  type: 'Positive / Happy Path' | 'Negative' | 'Edge Case' | 'Security' | 'Boundary';
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  preconditions: string;
  steps: string[];
  expectedResult: string;
  status: 'Pending' | 'Passed' | 'Failed';
  createdAt: string;
}

export interface GeneratedBugReport {
  id: string;
  rawExplanation: string;
  title: string;
  project: string;
  projectId?: string;
  projectKey?: string;
  severity: 'Critical' | 'Major' | 'Minor';
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  status: 'Open' | 'In Triage' | 'Investigating' | 'Resolved';
  environment: string;
  stepsToReproduce: string[];
  expectedBehavior: string;
  actualBehavior: string;
  rootCauseNotes: string;
  markdown: string;
  createdAt: string;
}

export interface ApiTestScenario {
  id: string;
  name: string;
  type: 'Happy Path' | 'Validation (400)' | 'Security (401/403)' | 'Boundary (422)' | 'SLA / Performance';
  method: string;
  url: string;
  expectedStatus: number;
  headers: Record<string, string>;
  payload?: any;
  assertion: string;
  description: string;
}

export interface GeneratedApiSuite {
  method: string;
  endpoint: string;
  headers: Record<string, string>;
  body: any;
  hasAuth: boolean;
  scenarios: ApiTestScenario[];
  playwrightCode: string;
  testCases: GeneratedTestCase[];
}

export interface ClarificationItem {
  id: string;
  category:
    | 'Error & Exception Handling'
    | 'Business Rules & Logic'
    | 'Security & Access Control'
    | 'Performance & Scale'
    | 'UX & Boundary Conditions';
  question: string;
  importance: 'Critical' | 'High' | 'Medium';
  reason: string;
}

export interface QaEstimation {
  totalHoursMin: number;
  totalHoursMax: number;
  storyPoints: number;
  complexity: 'Low' | 'Medium' | 'High' | 'Very High';
  estimatedTestCases: { min: number; max: number };
  breakdown: {
    phase: string;
    hours: string;
    description: string;
  }[];
  estimationFactors: string[];
}

export interface RequirementAnalysis {
  wordCount: number;
  testabilityScore: number;
  clarityScore: number;
  acceptanceCriteria: {
    id: string;
    text: string;
    type: 'Functional' | 'Validation' | 'Edge Case';
  }[];
  edgeCasesIdentified: string[];
  clarificationsToAsk: ClarificationItem[];
  roughEstimation: QaEstimation;
}

/**
 * Intelligent AI Agent logic that parses any user requirement and generates a comprehensive test suite
 */
export function generateTestCasesFromRequirement(
  requirement: string,
  moduleName: string = 'General'
): GeneratedTestCase[] {
  const trimmed = requirement.trim();
  if (!trimmed) return [];

  const lower = trimmed.toLowerCase();
  const sentences = trimmed
    .split(/(?<=[.?!;\n])\s+/)
    .map((s) => s.trim().replace(/^[-*•\d.]+\s*/, ''))
    .filter((s) => s.length > 5);

  const testCases: GeneratedTestCase[] = [];
  let index = 1;
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Extract key terms
  const numbersFound = trimmed.match(/\d+(?:\.\d+)?/g) || [];
  const primaryNumber = numbersFound[0] || null;
  const hasAuth = lower.includes('auth') || lower.includes('login') || lower.includes('oauth') || lower.includes('token') || lower.includes('password');
  const hasPayment = lower.includes('payment') || lower.includes('checkout') || lower.includes('stripe') || lower.includes('card') || lower.includes('order');
  const hasUpload = lower.includes('upload') || lower.includes('file') || lower.includes('image') || lower.includes('pdf');
  const hasTimer = lower.includes('minute') || lower.includes('second') || lower.includes('hour') || lower.includes('expire') || lower.includes('timeout');
  const hasCart = lower.includes('cart') || lower.includes('inventory') || lower.includes('stock');

  const actionSubject = sentences[0] || trimmed.slice(0, 75);

  // 1. Positive / Happy Path Test
  testCases.push({
    id: `TC-${String(index++).padStart(2, '0')}`,
    title: `Verify successful standard execution of: "${actionSubject.slice(0, 60)}${actionSubject.length > 60 ? '...' : ''}"`,
    module: moduleName,
    type: 'Positive / Happy Path',
    priority: 'Critical',
    preconditions: `User is authenticated with appropriate permissions in ${moduleName}; backend service is healthy.`,
    steps: [
      `Navigate to the ${moduleName} feature screen.`,
      'Enter valid, well-formed input parameters adhering to requirement specifications.',
      'Trigger the primary submission action button.',
      'Observe the UI transition, feedback notification, and network status.',
    ],
    expectedResult: 'Operation completes successfully with HTTP 200/201, state updates in the datastore, and a success confirmation banner is displayed.',
    status: 'Pending',
    createdAt: now,
  });

  // 2. Negative - Missing Mandatory Fields
  testCases.push({
    id: `TC-${String(index++).padStart(2, '0')}`,
    title: `Validate field-level error handling when mandatory inputs are omitted or blank`,
    module: moduleName,
    type: 'Negative',
    priority: 'High',
    preconditions: 'Client-side and backend input validation schemas are enabled.',
    steps: [
      `Access the ${moduleName} input interface.`,
      'Leave all mandatory/required fields blank or clear default inputs.',
      'Attempt to trigger the submit / save action.',
      'Verify whether submission is prevented client-side.',
    ],
    expectedResult: 'System halts form submission, highlights required fields in red with inline error copy (e.g. "This field is required"), and issues no unhandled 5xx errors.',
    status: 'Pending',
    createdAt: now,
  });

  // 3. Negative - Malformed Format & Data Type Validation
  testCases.push({
    id: `TC-${String(index++).padStart(2, '0')}`,
    title: `Verify rejection of malformed data formats, invalid character sets, and out-of-range types`,
    module: moduleName,
    type: 'Negative',
    priority: 'High',
    preconditions: 'Data format validation rules (regex, types) are configured.',
    steps: [
      `Provide malformed strings (e.g. text in numeric fields, invalid email format, special symbols: !@#$%^&*()).`,
      'Attempt submission.',
      'Inspect validation response and field warning states.',
    ],
    expectedResult: 'The application detects format invalidity, blocks payload dispatch, and displays specific format guidance to the user.',
    status: 'Pending',
    createdAt: now,
  });

  // 4. Boundary Value Analysis (BVA)
  const boundaryContext = primaryNumber
    ? `threshold value of ${primaryNumber} (Min-1: ${Math.max(0, Number(primaryNumber) - 1)}, Exact: ${primaryNumber}, Max+1: ${Number(primaryNumber) + 1})`
    : 'minimum and maximum character / value limits';

  testCases.push({
    id: `TC-${String(index++).padStart(2, '0')}`,
    title: `Boundary Value Analysis (BVA) across ${boundaryContext}`,
    module: moduleName,
    type: 'Boundary',
    priority: 'High',
    preconditions: 'Field constraint thresholds and database column length limits are active.',
    steps: [
      primaryNumber
        ? `Submit value exactly at lower bound, exact threshold (${primaryNumber}), and exceeding threshold (${Number(primaryNumber) + 1}).`
        : 'Enter maximum allowed character length, maximum + 1 character, and minimum allowed length.',
      'Submit each variation sequentially.',
      'Verify truncation prevention and schema enforcement.',
    ],
    expectedResult: 'Values within boundary limits are processed accurately; values exceeding limits are gracefully rejected without data truncation.',
    status: 'Pending',
    createdAt: now,
  });

  // 5. Edge Case - Concurrency & Rapid Double-Submission
  testCases.push({
    id: `TC-${String(index++).padStart(2, '0')}`,
    title: `Verify concurrency resiliency and idempotency against rapid double-clicks on submit`,
    module: moduleName,
    type: 'Edge Case',
    priority: 'High',
    preconditions: 'User is ready to trigger submission with valid data.',
    steps: [
      'Fill in valid form data.',
      'Rapidly double-click or multi-tap the submit button within 150ms.',
      'Verify button state immediately upon initial click.',
      'Inspect network tab for duplicate HTTP requests.',
    ],
    expectedResult: 'Submit button disables immediately (showing a loading spinner); only one request is dispatched to prevent duplicate records or charges.',
    status: 'Pending',
    createdAt: now,
  });

  // 6. Edge Case - Network Latency & Timeout Degradation
  testCases.push({
    id: `TC-${String(index++).padStart(2, '0')}`,
    title: `Verify graceful degradation during high network latency (>5000ms) or gateway timeout`,
    module: moduleName,
    type: 'Edge Case',
    priority: 'Medium',
    preconditions: 'Network throttling configured (Slow 3G or simulated 6000ms server delay).',
    steps: [
      'Trigger the feature action under throttled network conditions.',
      'Observe loading indicator persistence.',
      'Simulate a server timeout (HTTP 504 / connection abort).',
    ],
    expectedResult: 'Application presents a user-friendly retry banner ("Connection timed out. Please try again") without freezing or wiping existing input.',
    status: 'Pending',
    createdAt: now,
  });

  // 7. Domain Specific: Auth / Security / Token
  if (hasAuth || hasPayment) {
    testCases.push({
      id: `TC-${String(index++).padStart(2, '0')}`,
      title: `Ensure unauthenticated or expired token request is rejected with HTTP 401/403`,
      module: moduleName,
      type: 'Security',
      priority: 'Critical',
      preconditions: 'Session token is expired or authorization header is omitted.',
      steps: [
        'Attempt to trigger the target API/action without valid session authorization.',
        'Observe server response status and application routing.',
      ],
      expectedResult: 'System returns HTTP 401 Unauthorized, terminates session securely, and redirects user to login without exposing internal stack traces.',
      status: 'Pending',
      createdAt: now,
    });
  }

  // 8. Domain Specific: Timer / Expiration / Cart
  if (hasTimer || hasCart) {
    testCases.push({
      id: `TC-${String(index++).padStart(2, '0')}`,
      title: `Validate state transition when expiration threshold is reached`,
      module: moduleName,
      type: 'Edge Case',
      priority: 'High',
      preconditions: 'Timer or hold reservation initialized.',
      steps: [
        'Initiate the time-sensitive action (e.g. hold reservation or OTP window).',
        'Wait until expiration timestamp elapses.',
        'Attempt to complete transaction post-expiration.',
      ],
      expectedResult: 'System detects expired state server-side, prevents completion, releases held resources, and prompts user to restart.',
      status: 'Pending',
      createdAt: now,
    });
  }

  // 9. State Preservation on Validation Error
  testCases.push({
    id: `TC-${String(index++).padStart(2, '0')}`,
    title: `Verify form data preservation and focus placement when validation error occurs`,
    module: moduleName,
    type: 'Positive / Happy Path',
    priority: 'Medium',
    preconditions: 'Multi-field form rendered with user entries.',
    steps: [
      'Fill in 4+ fields, intentionally leaving 1 field with invalid data.',
      'Submit the form and observe error state.',
      'Inspect remaining previously-filled fields.',
    ],
    expectedResult: 'Valid input fields retain their entered values (no frustrating wipeout); focus automatically shifts to the first invalid input.',
    status: 'Pending',
    createdAt: now,
  });

  return testCases;
}

/**
 * Intelligent AI Agent logic that analyzes raw user explanation of a bug
 * and rephrases title, steps to reproduce, expected behavior, actual behavior, and root cause notes.
 */
export function generateBugReportFromExplanation(
  explanation: string,
  project: string = 'Active Project',
  environment: string = 'Staging'
): GeneratedBugReport {
  const trimmed = explanation.trim();
  const lower = trimmed.toLowerCase();

  // 1. Severity & Priority Detection
  let severity: GeneratedBugReport['severity'] = 'Major';
  let priority: GeneratedBugReport['priority'] = 'P2';

  if (
    lower.includes('crash') ||
    lower.includes('500') ||
    lower.includes('fatal') ||
    lower.includes('white screen') ||
    lower.includes('blank screen') ||
    lower.includes('freeze') ||
    lower.includes('loop') ||
    lower.includes('leak') ||
    lower.includes('security') ||
    lower.includes('data loss') ||
    lower.includes('double charge')
  ) {
    severity = 'Critical';
    priority = 'P1';
  } else if (
    lower.includes('typo') ||
    lower.includes('color') ||
    lower.includes('alignment') ||
    lower.includes('font') ||
    lower.includes('spacing') ||
    lower.includes('cosmetic') ||
    lower.includes('tooltip')
  ) {
    severity = 'Minor';
    priority = 'P3';
  }

  // 2. Intelligent Extraction of Action, Symptom, and Expected Contrast
  let actionClause = '';
  let symptomClause = '';
  let expectedClause = '';

  // Check for "instead of", "should", "expected"
  const contrastMatch = trimmed.match(/(?:instead\s+of|rather\s+than|should\s+be|expected\s+to|expected:)\s+([^.]+)/i);
  if (contrastMatch) {
    expectedClause = contrastMatch[1].trim();
  }

  // Check for trigger/action: "when ...", "after ...", "uploading ...", "clicking ..."
  const whenMatch = trimmed.match(/(?:when|if|while|after|upon|on)\s+([^,]+?)(?:\s+(?:it|the|app|system|browser)\s+|\s*,\s*)/i);
  if (whenMatch) {
    actionClause = whenMatch[1].trim();
  }

  // Fallback action detection from common patterns
  if (!actionClause) {
    if (lower.includes('checkout') || lower.includes('cart')) actionClause = 'Submitting order checkout';
    else if (lower.includes('login') || lower.includes('auth')) actionClause = 'Authenticating user session';
    else if (lower.includes('upload')) actionClause = 'Uploading media asset';
    else if (lower.includes('token') || lower.includes('refresh')) actionClause = 'Refreshing auth token';
    else {
      actionClause = trimmed.split(/[,.;]/)[0]?.slice(0, 60) || 'Performing user action';
    }
  }

  // Detect Symptom / Defect
  if (lower.includes('500') || lower.includes('internal server error')) {
    symptomClause = 'HTTP 500 Internal Server Error with blank screen';
  } else if (lower.includes('white screen') || lower.includes('blank screen')) {
    symptomClause = 'client viewport crashes to blank white screen';
  } else if (lower.includes('loop') && lower.includes('network')) {
    symptomClause = 'indefinite network loop freezing browser tab';
  } else if (lower.includes('hang') || lower.includes('freeze')) {
    symptomClause = 'process hangs indefinitely without progress feedback';
  } else if (lower.includes('crash')) {
    symptomClause = 'application unhandled crash';
  } else {
    symptomClause = 'unexpected system behavior';
  }

  // 3. Professional Rephrased Title
  // Standard format: [Project/Module] Action triggers Symptom under Condition
  let cleanAction = actionClause.replace(/^(user\s+clicks|i\s+click|when\s+i|when\s+user)\s*/i, '');
  cleanAction = cleanAction.charAt(0).toUpperCase() + cleanAction.slice(1);

  let professionalTitle = `[${project}] ${cleanAction} results in ${symptomClause}`;
  if (professionalTitle.length > 115) {
    professionalTitle = `[${project}] ${cleanAction.slice(0, 50)}... triggers ${symptomClause}`;
  }

  // 4. Rephrased Steps to Reproduce
  const steps: string[] = [];
  steps.push(`Open the application and log into ${project} in the ${environment} environment.`);

  if (lower.includes('empty') && (lower.includes('cart') || lower.includes('card'))) {
    steps.push('Ensure the target state is empty (e.g. 0 items in cart, or leave the input field empty).');
  } else if (lower.includes('larger than') || lower.includes('5mb') || lower.includes('upload')) {
    steps.push('Select a file or asset that exceeds the threshold (e.g. payload > 5MB).');
  } else if (lower.includes('inactivity') || lower.includes('15 minutes') || lower.includes('idle')) {
    steps.push('Simulate the idle/inactivity window or allow session timer to expire.');
  } else {
    steps.push(`Navigate to the affected interface (${cleanAction.slice(0, 50)}).`);
  }

  steps.push(`Execute the trigger action: "${cleanAction.slice(0, 65)}".`);
  steps.push('Observe the client viewport rendering, JavaScript console errors, and network inspection tab.');

  // 5. Rephrased Expected Behavior
  let expectedBehavior = '';
  if (expectedClause) {
    let cleanExp = expectedClause.replace(/^(showing|displaying|having)\s*/i, '');
    expectedBehavior = `The application should validate state prior to execution, remain interactive, and properly display: "${cleanExp}" without crashing or returning unhandled 5xx exceptions.`;
  } else if (lower.includes('500') || lower.includes('crash') || lower.includes('blank')) {
    expectedBehavior = 'The application should gracefully intercept the condition, display an informative inline validation message to the user, and maintain stable application state without throwing an HTTP 500 error or blanking out the viewport.';
  } else if (lower.includes('loop') || lower.includes('network')) {
    expectedBehavior = 'The client service should bound retry attempts (e.g. maximum 3 retries with exponential backoff), gracefully terminate on failure, and alert the user without freezing the browser.';
  } else if (lower.includes('hang') || lower.includes('upload')) {
    expectedBehavior = 'The uploader should validate file constraints client-side before dispatching, display an active progress bar, and show a clear error alert if the file exceeds size limits.';
  } else {
    expectedBehavior = 'The system should handle user input gracefully according to design specifications, provide explicit feedback, and retain stable state.';
  }

  // 6. Rephrased Actual Behavior
  let actualBehavior = '';
  if (lower.includes('500') && (lower.includes('white screen') || lower.includes('blank'))) {
    actualBehavior = 'The server returns an unhandled HTTP 500 Internal Server Error, the client rendering engine unmounts into a completely blank white screen, and no user-facing recovery or validation message is displayed.';
  } else if (lower.includes('loop')) {
    actualBehavior = 'The service enters an infinite execution loop, flooding the network layer with rapid successive requests and causing the browser tab to become completely unresponsive/frozen.';
  } else if (lower.includes('hang') || lower.includes('freeze')) {
    actualBehavior = 'The operation initiates but hangs indefinitely without a timeout listener or progress bar; user is left on an unresponsive screen with no error guidance.';
  } else {
    actualBehavior = `The application fails with symptom: "${trimmed.slice(0, 180)}". Required state transitions and error recovery are missing.`;
  }

  // 7. Root Cause Hypothesis
  let rootCauseNotes = '';
  if (lower.includes('500') || lower.includes('empty')) {
    rootCauseNotes = 'Likely missing null/empty-state check in the controller handler before invoking downstream service methods, resulting in an unhandled NullPointerException or 500 server crash.';
  } else if (lower.includes('token') || lower.includes('loop')) {
    rootCauseNotes = 'Auth interceptor is likely intercepting 401 responses and re-triggering the same failing refresh endpoint without a termination base condition or retry limit.';
  } else if (lower.includes('upload') || lower.includes('5mb')) {
    rootCauseNotes = 'Missing client-side file size guard (`file.size > MAX_BYTES`) and absent upload timeout/abort listener on the XMLHttpRequest/Fetch handler.';
  } else {
    rootCauseNotes = `Automated triage categorized as ${severity} (${priority}) based on failure symptom analysis.`;
  }

  // 8. Generate formatted markdown for Jira / GitHub / GitLab
  const bugId = `BUG-${Math.floor(100 + Math.random() * 900)}`;
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const markdown = `## ${professionalTitle}
- **Defect ID**: ${bugId}
- **Project**: ${project}
- **Environment**: ${environment}
- **Severity**: ${severity} | **Priority**: ${priority}
- **Detected**: ${now}

### Steps to Reproduce:
${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}

### Expected Behavior:
${expectedBehavior}

### Actual Behavior:
${actualBehavior}

### Root Cause Analysis & Diagnostic Notes:
${rootCauseNotes}

### Raw User Notes:
> "${trimmed}"
`;

  return {
    id: bugId,
    rawExplanation: trimmed,
    title: professionalTitle,
    project,
    severity,
    priority,
    status: 'In Triage',
    environment,
    stepsToReproduce: steps,
    expectedBehavior,
    actualBehavior,
    rootCauseNotes,
    markdown,
    createdAt: now,
  };
}

/**
 * Intelligent Requirement Analysis logic
 */
export function analyzeRequirementText(text: string): RequirementAnalysis {
  const trimmed = text.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  if (wordCount === 0) {
    return {
      wordCount: 0,
      testabilityScore: 0,
      clarityScore: 0,
      acceptanceCriteria: [],
      edgeCasesIdentified: [],
      clarificationsToAsk: [],
      roughEstimation: {
        totalHoursMin: 0,
        totalHoursMax: 0,
        storyPoints: 0,
        complexity: 'Low',
        estimatedTestCases: { min: 0, max: 0 },
        breakdown: [],
        estimationFactors: [],
      },
    };
  }

  const lower = trimmed.toLowerCase();
  const lines = trimmed.split('\n').map((l) => l.trim()).filter(Boolean);
  const criteria: RequirementAnalysis['acceptanceCriteria'] = [];
  const edgeCases: string[] = [];

  let count = 1;
  lines.forEach((l) => {
    if (/\b(must|should|if|when|then|validate|verify|ensure|display|calculate)\b/i.test(l)) {
      criteria.push({
        id: `AC-${count++}`,
        text: l.replace(/^\d+[\.\)]\s*/, ''),
        type: l.toLowerCase().includes('validate') ? 'Validation' : l.toLowerCase().includes('if') ? 'Edge Case' : 'Functional',
      });
    }
  });

  if (criteria.length === 0 && wordCount > 5) {
    criteria.push({
      id: 'AC-1',
      text: `Primary user requirement: ${trimmed.slice(0, 80)}`,
      type: 'Functional',
    });
  }

  if (lower.includes('timeout') || lower.includes('latency')) {
    edgeCases.push('Network latency timeout and retry degradation');
  }
  if (lower.includes('empty') || lower.includes('null')) {
    edgeCases.push('Null / empty state boundary input handling');
  }
  if (lower.includes('concurrent') || lower.includes('multiple')) {
    edgeCases.push('Concurrency / race condition during simultaneous submissions');
  }
  if (edgeCases.length === 0) {
    edgeCases.push('Boundary and negative inputs validation', 'Network timeout handling');
  }

  // --- SMART PRE-TESTING CLARIFICATION QUESTIONS ---
  const clarifications: ClarificationItem[] = [];
  let qIdx = 1;

  // 1. Auth, Tokens, OAuth, Cookie
  if (lower.includes('oauth') || lower.includes('auth') || lower.includes('login') || lower.includes('google') || lower.includes('github')) {
    clarifications.push({
      id: `CQ-${qIdx++}`,
      category: 'Security & Access Control',
      question: 'What is the expected fallback if the external OAuth provider (Google/GitHub) is unreachable, rate-limited, or returns a 5xx?',
      importance: 'Critical',
      reason: 'Prevents silent login failures and verifies user-friendly error codes instead of blank screens.',
    });
    clarifications.push({
      id: `CQ-${qIdx++}`,
      category: 'Security & Access Control',
      question: 'Should existing sessions across other browser tabs/devices be immediately revoked upon password reset or manual logout?',
      importance: 'High',
      reason: 'Required for security compliance and session-hijacking vulnerability testing.',
    });
  }

  // 2. Cookie / Token expiration / Refresh
  if (lower.includes('token') || lower.includes('cookie') || lower.includes('session') || lower.includes('expiration') || lower.includes('refresh')) {
    clarifications.push({
      id: `CQ-${qIdx++}`,
      category: 'Security & Access Control',
      question: 'How is silent token refresh handled when an API request is in-flight at the exact moment of token expiration?',
      importance: 'High',
      reason: 'Ensures background requests do not fail with unexpected 401s while the user is actively working.',
    });
  }

  // 3. Cart, Inventory, Reservation, Expiration
  if (lower.includes('cart') || lower.includes('inventory') || lower.includes('reservation') || lower.includes('stock') || lower.includes('hold')) {
    clarifications.push({
      id: `CQ-${qIdx++}`,
      category: 'Business Rules & Logic',
      question: 'How does the system resolve race conditions if two shoppers add the exact last stock item to their carts at the same second?',
      importance: 'Critical',
      reason: 'Verifies database row-level locking or optimistic concurrency to prevent overselling.',
    });
    clarifications.push({
      id: `CQ-${qIdx++}`,
      category: 'Business Rules & Logic',
      question: 'If the user leaves the page or loses internet connection during the 15-minute reservation, does the timer run server-side or client-side?',
      importance: 'High',
      reason: 'Client-side timers can be manipulated by changing local OS clocks; must be validated server-side.',
    });
  }

  // 4. Payment, Checkout, Financial
  if (lower.includes('payment') || lower.includes('checkout') || lower.includes('money') || lower.includes('price') || lower.includes('order')) {
    clarifications.push({
      id: `CQ-${qIdx++}`,
      category: 'Error & Exception Handling',
      question: 'Is idempotency implemented (e.g. Idempotency-Key headers) to prevent duplicate card charges if the user double-clicks "Submit"?',
      importance: 'Critical',
      reason: 'Duplicate payment is a P1 revenue and customer trust risk.',
    });
    clarifications.push({
      id: `CQ-${qIdx++}`,
      category: 'Error & Exception Handling',
      question: 'What is the compensation / rollback workflow if payment succeeds but order fulfillment or inventory decrement fails downstream?',
      importance: 'Critical',
      reason: 'Tests distributed transaction failure states and automatic refunds.',
    });
  }

  // 5. Error messaging & Status Codes
  if (lower.includes('error') || lower.includes('fail') || lower.includes('invalid') || lower.includes('code')) {
    clarifications.push({
      id: `CQ-${qIdx++}`,
      category: 'Error & Exception Handling',
      question: 'Are the exact user-facing error message copy and corresponding HTTP error codes (e.g. 400 vs 409 vs 422) documented in an API spec?',
      importance: 'High',
      reason: 'Allows QA to verify exact error text against design specs rather than generic "Something went wrong".',
    });
  } else {
    clarifications.push({
      id: `CQ-${qIdx++}`,
      category: 'Error & Exception Handling',
      question: 'What are the explicit error states, HTTP status codes, and user alerts when validation fails or dependencies are unreachable?',
      importance: 'Medium',
      reason: 'Negative testing requires precise expected responses rather than developer assumptions.',
    });
  }

  // 6. RBAC & Permissions
  if (lower.includes('user') || lower.includes('role') || lower.includes('admin') || lower.includes('permission')) {
    clarifications.push({
      id: `CQ-${qIdx++}`,
      category: 'Security & Access Control',
      question: 'Which specific user roles (Admin, Editor, Viewer, Guest) have permission to execute this action, and what HTTP response is returned for unauthorized roles (401 vs 403)?',
      importance: 'High',
      reason: 'Crucial for testing RBAC boundaries and preventing unauthorized API execution.',
    });
  }

  // 7. Data volume & Performance
  if (lower.includes('export') || lower.includes('list') || lower.includes('filter') || lower.includes('search') || lower.includes('history')) {
    clarifications.push({
      id: `CQ-${qIdx++}`,
      category: 'Performance & Scale',
      question: 'What pagination limit and timeout threshold apply when retrieving large data volumes (>10,000 records)?',
      importance: 'Medium',
      reason: 'Determines dataset size for performance and UI virtualization testing.',
    });
  }

  // 8. General Boundary / Offline / Mobile question if list is still small
  if (clarifications.length < 3) {
    clarifications.push({
      id: `CQ-${qIdx++}`,
      category: 'UX & Boundary Conditions',
      question: 'What are the field character limits (min/max), accepted character sets (UTF-8, emojis, special characters), and mobile responsive behaviors?',
      importance: 'Medium',
      reason: 'Boundary value analysis requires exact min/max definitions.',
    });
    clarifications.push({
      id: `CQ-${qIdx++}`,
      category: 'UX & Boundary Conditions',
      question: 'How should the application behave under intermittent offline connectivity or sudden network reconnection?',
      importance: 'Medium',
      reason: 'Ensures state preservation and user-friendly offline retry banners.',
    });
  }

  // --- ROUGH QA EFFORT ESTIMATION ---
  // Complexity factors:
  const factors: string[] = [];
  let complexityScore = 1; // 1: Low, 2: Medium, 3: High, 4: Very High

  if (criteria.length >= 4) {
    complexityScore += 1;
    factors.push(`${criteria.length} distinct acceptance criteria rules`);
  }
  if (lower.includes('oauth') || lower.includes('payment') || lower.includes('inventory') || lower.includes('token')) {
    complexityScore += 1.5;
    factors.push('External third-party integration / stateful session & transaction logic');
  }
  if (lower.includes('concurrent') || lower.includes('reservation') || lower.includes('timer') || lower.includes('15 minutes')) {
    complexityScore += 1;
    factors.push('Time-based expiration / concurrency & race-condition handling');
  }
  if (lower.includes('security') || lower.includes('encrypted') || lower.includes('cookie')) {
    complexityScore += 0.5;
    factors.push('Security headers & cookie transport validation');
  }
  if (wordCount > 60) {
    complexityScore += 0.5;
    factors.push('Extensive functional scope & multi-step user journey');
  }
  if (factors.length === 0) {
    factors.push('Standard CRUD validation & straightforward happy path flow');
  }

  let complexity: QaEstimation['complexity'] = 'Low';
  let storyPoints = 1;
  let minCases = 4;
  let maxCases = 6;
  let designHours = 1.5;
  let dataHours = 0.5;
  let execHours = 2.0;
  let edgeHours = 1.5;
  let retestHours = 1.0;

  if (complexityScore >= 3.5) {
    complexity = 'Very High';
    storyPoints = 5;
    minCases = 14;
    maxCases = 22;
    designHours = 4.0;
    dataHours = 2.5;
    execHours = 7.0;
    edgeHours = 4.5;
    retestHours = 3.0;
  } else if (complexityScore >= 2.5) {
    complexity = 'High';
    storyPoints = 3;
    minCases = 10;
    maxCases = 16;
    designHours = 3.0;
    dataHours = 1.5;
    execHours = 4.5;
    edgeHours = 3.0;
    retestHours = 2.0;
  } else if (complexityScore >= 1.8) {
    complexity = 'Medium';
    storyPoints = 2;
    minCases = 7;
    maxCases = 11;
    designHours = 2.0;
    dataHours = 1.0;
    execHours = 3.0;
    edgeHours = 2.0;
    retestHours = 1.5;
  }

  const totalMin = Math.round(designHours + dataHours + execHours + edgeHours + retestHours);
  const totalMax = Math.round(totalMin * 1.35);

  const roughEstimation: QaEstimation = {
    totalHoursMin: totalMin,
    totalHoursMax: totalMax,
    storyPoints,
    complexity,
    estimatedTestCases: { min: minCases, max: maxCases },
    breakdown: [
      {
        phase: 'Test Design & Scenarios Mapping',
        hours: `${designHours.toFixed(1)} hrs`,
        description: 'Documenting functional, negative, boundary & security test cases.',
      },
      {
        phase: 'Test Data & Mock Setup',
        hours: `${dataHours.toFixed(1)} hrs`,
        description: 'Creating test accounts, simulated OAuth tokens, and boundary payloads.',
      },
      {
        phase: 'Functional & Positive Execution (Cycle 1)',
        hours: `${execHours.toFixed(1)} hrs`,
        description: 'Executing primary user workflows and happy path scenarios.',
      },
      {
        phase: 'Negative, Boundary & Concurrency Tests',
        hours: `${edgeHours.toFixed(1)} hrs`,
        description: 'Testing edge cases, timeouts, invalid inputs, and concurrency.',
      },
      {
        phase: 'Defect Logging & Retest Buffer',
        hours: `${retestHours.toFixed(1)} hrs`,
        description: 'Triage, logging detailed bug reports, and verifying developer fixes.',
      },
    ],
    estimationFactors: factors,
  };

  const testabilityScore = Math.min(98, Math.max(70, Math.floor(65 + criteria.length * 7 + (wordCount > 30 ? 10 : 0))));
  const clarityScore = Math.min(95, Math.max(68, Math.floor(60 + criteria.length * 8)));

  return {
    wordCount,
    testabilityScore,
    clarityScore,
    acceptanceCriteria: criteria,
    edgeCasesIdentified: edgeCases,
    clarificationsToAsk: clarifications,
    roughEstimation,
  };
}

/**
 * Parses any cURL command or raw endpoint and generates a comprehensive API test suite
 */
export function generateApiTestSuiteFromCurl(curlInput: string): GeneratedApiSuite {
  const trimmed = curlInput.trim();

  // Extract Method
  let method = 'GET';
  const methodMatch = trimmed.match(/(?:-X|--request)\s+([A-Z]+)/i);
  if (methodMatch) {
    method = methodMatch[1].toUpperCase();
  } else if (/--data|-d\b/i.test(trimmed)) {
    method = 'POST';
  }

  // Extract URL
  let endpoint = 'https://api.example.com/v1/resource';
  const urlMatch =
    trimmed.match(/["'](https?:\/\/[^"']+)["']/i) ||
    trimmed.match(/\b(https?:\/\/[^\s"'\\]+)/i);
  if (urlMatch) {
    endpoint = urlMatch[1];
  }

  // Extract Headers
  const headers: Record<string, string> = {};
  const headerRegex = /(?:-H|--header)\s+["']([^"']+)["']/gi;
  let hMatch;
  while ((hMatch = headerRegex.exec(trimmed)) !== null) {
    const colonIdx = hMatch[1].indexOf(':');
    if (colonIdx > 0) {
      const key = hMatch[1].slice(0, colonIdx).trim();
      const val = hMatch[1].slice(colonIdx + 1).trim();
      headers[key] = val;
    }
  }

  const hasAuth = Boolean(
    headers['Authorization'] ||
    headers['authorization'] ||
    /Bearer\s+|api-key|token/i.test(trimmed)
  );

  // Extract Payload
  let body: any = null;
  const dataMatch =
    trimmed.match(/(?:--data-raw|--data|-d)\s+['"]([\s\S]*?)['"](?:\s+-[A-Za-z]|\s*$)/) ||
    trimmed.match(/(?:--data-raw|--data|-d)\s+['"]?(\{[\s\S]*?\})['"]?/);

  if (dataMatch) {
    try {
      body = JSON.parse(dataMatch[1].replace(/\\n/g, '').replace(/\\"/g, '"'));
    } catch {
      body = { raw: dataMatch[1] };
    }
  }

  const bodyKeys = body && typeof body === 'object' && !Array.isArray(body) ? Object.keys(body) : [];
  const primaryField = bodyKeys[0] || 'id';

  // Construct Scenarios
  const scenarios: ApiTestScenario[] = [];
  const testCases: GeneratedTestCase[] = [];
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // 1. Happy Path (200 / 201)
  const happyStatus = method === 'POST' ? 201 : 200;
  scenarios.push({
    id: 'SC-01',
    name: `Verify ${method} ${happyStatus} Success Response (Happy Path)`,
    type: 'Happy Path',
    method,
    url: endpoint,
    expectedStatus: happyStatus,
    headers: { ...headers },
    payload: body,
    assertion: `expect(response.status()).toBe(${happyStatus}); expect(await response.json()).toBeDefined();`,
    description: `Submits valid parameters with correct headers. Expects HTTP ${happyStatus} and valid response payload schema.`,
  });

  testCases.push({
    id: 'TC-API-01',
    title: `Verify ${method} ${endpoint} returns HTTP ${happyStatus} with valid payload`,
    module: 'API Validation',
    type: 'Positive / Happy Path',
    priority: 'Critical',
    preconditions: `API service is active. Authentication headers configured.`,
    steps: [
      `Dispatch ${method} request to ${endpoint}.`,
      `Pass declared headers and valid request body.`,
      `Assert status code equals ${happyStatus} and schema matches baseline.`,
    ],
    expectedResult: `HTTP ${happyStatus} received with valid JSON response payload under 500ms.`,
    status: 'Pending',
    createdAt: now,
  });

  // 2. Negative 400 (Missing Required Parameter)
  if (body && bodyKeys.length > 0) {
    const mutatedBody = { ...body };
    delete mutatedBody[primaryField];
    scenarios.push({
      id: 'SC-02',
      name: `Verify 400 Bad Request when required field "${primaryField}" is omitted`,
      type: 'Validation (400)',
      method,
      url: endpoint,
      expectedStatus: 400,
      headers: { ...headers },
      payload: mutatedBody,
      assertion: `expect(response.status()).toBe(400); expect(await response.text()).toContain('error');`,
      description: `Omit required parameter "${primaryField}". System must reject request with HTTP 400 Bad Request and descriptive validation error.`,
    });

    testCases.push({
      id: 'TC-API-02',
      title: `Ensure API rejects request with HTTP 400 when "${primaryField}" is omitted`,
      module: 'API Validation',
      type: 'Negative',
      priority: 'High',
      preconditions: 'Schema validation active on gateway.',
      steps: [
        `Dispatch ${method} request to ${endpoint} with field "${primaryField}" removed.`,
        'Inspect response status and error body.',
      ],
      expectedResult: 'System returns HTTP 400 with explicit error message indicating missing required parameter.',
      status: 'Pending',
      createdAt: now,
    });
  }

  // 3. Security 401 Unauthorized (Missing Token)
  const headersWithoutAuth = { ...headers };
  delete headersWithoutAuth['Authorization'];
  delete headersWithoutAuth['authorization'];

  scenarios.push({
    id: 'SC-03',
    name: 'Verify 401 Unauthorized when Authorization header is omitted',
    type: 'Security (401/403)',
    method,
    url: endpoint,
    expectedStatus: 401,
    headers: headersWithoutAuth,
    payload: body,
    assertion: `expect([401, 403]).toContain(response.status());`,
    description: 'Trigger request without authorization token. Gateway must deny execution with HTTP 401 Unauthorized.',
  });

  testCases.push({
    id: 'TC-API-03',
    title: `Verify endpoint enforces authorization and returns HTTP 401 when token is missing`,
    module: 'API Security',
    type: 'Security',
    priority: 'Critical',
    preconditions: 'Endpoint requires authenticated session or API key.',
    steps: [
      `Execute ${method} request omitting Authorization header.`,
      'Verify gateway refusal.',
    ],
    expectedResult: 'HTTP 401 Unauthorized returned; zero sensitive record data disclosed.',
    status: 'Pending',
    createdAt: now,
  });

  // 4. Boundary / Type Mismatch 422 (Type Injection)
  if (body && bodyKeys.length > 0) {
    const typeMismatchBody = { ...body, [primaryField]: 999999999999999999999 };
    scenarios.push({
      id: 'SC-04',
      name: `Verify 422 Unprocessable when "${primaryField}" violates type schema`,
      type: 'Boundary (422)',
      method,
      url: endpoint,
      expectedStatus: 422,
      headers: { ...headers },
      payload: typeMismatchBody,
      assertion: `expect([400, 422]).toContain(response.status());`,
      description: `Inject out-of-bounds or unexpected data type into "${primaryField}". Endpoint must reject with 400 or 422 without unhandled 500 crash.`,
    });

    testCases.push({
      id: 'TC-API-04',
      title: `Verify boundary rejection (HTTP 422) for out-of-range "${primaryField}"`,
      module: 'API Validation',
      type: 'Boundary',
      priority: 'High',
      preconditions: 'Data-type validation middleware enabled.',
      steps: [
        `Send ${method} request with extreme boundary / malformed type in "${primaryField}".`,
        'Verify schema validator intercepts before database write.',
      ],
      expectedResult: 'HTTP 422 or 400 returned cleanly without server 500 exception.',
      status: 'Pending',
      createdAt: now,
    });
  }

  // 5. Security XSS / SQLi Payload
  if (body && bodyKeys.length > 0) {
    const sqliBody = { ...body, [primaryField]: "' OR '1'='1" };
    scenarios.push({
      id: 'SC-05',
      name: `Verify SQLi / XSS payload sanitization on "${primaryField}"`,
      type: 'Security (401/403)',
      method,
      url: endpoint,
      expectedStatus: 400,
      headers: { ...headers },
      payload: sqliBody,
      assertion: `expect(response.status()).not.toBe(500); expect([400, 422]).toContain(response.status());`,
      description: `Inject SQL / Script characters into input. Endpoint must sanitize input and prevent database execution without crashing.`,
    });

    testCases.push({
      id: 'TC-API-05',
      title: `Validate SQL Injection and XSS character sanitization on "${primaryField}"`,
      module: 'API Security',
      type: 'Security',
      priority: 'Critical',
      preconditions: 'WAF and input sanitization layer configured.',
      steps: [
        `Supply "' OR '1'='1" in field "${primaryField}".`,
        'Submit request and check server diagnostics.',
      ],
      expectedResult: 'System sanitized or rejected payload; no SQL exception exposed.',
      status: 'Pending',
      createdAt: now,
    });
  }

  // 6. SLA Performance Assertion
  scenarios.push({
    id: 'SC-06',
    name: 'Verify API Response Time SLA (< 500ms latency)',
    type: 'SLA / Performance',
    method,
    url: endpoint,
    expectedStatus: happyStatus,
    headers: { ...headers },
    payload: body,
    assertion: `const start = Date.now(); const res = await request.${method.toLowerCase()}('${endpoint}', ...); expect(Date.now() - start).toBeLessThan(500);`,
    description: 'Measures round-trip latency under nominal network conditions. Asserts total duration is under SLA threshold of 500ms.',
  });

  testCases.push({
    id: 'TC-API-06',
    title: `Assert ${method} ${endpoint} response latency is strictly under 500ms`,
    module: 'API Performance',
    type: 'Edge Case',
    priority: 'Medium',
    preconditions: 'Nominal staging network environment.',
    steps: [
      `Benchmark request execution duration across 5 sequential requests.`,
      'Assert 95th percentile latency is < 500ms.',
    ],
    expectedResult: 'API satisfies latency SLA threshold of 500ms.',
    status: 'Pending',
    createdAt: now,
  });

  // Generate Playwright TypeScript Code
  const headersString = JSON.stringify(headers, null, 4);
  const bodyString = body ? JSON.stringify(body, null, 4) : 'undefined';

  const playwrightCode = `import { test, expect } from '@playwright/test';

test.describe('${method} ${endpoint} API Test Suite', () => {
  const endpoint = '${endpoint}';
  const defaultHeaders = ${headersString};
  const validPayload = ${bodyString};

  test('TC-API-01: Happy Path returns HTTP ${happyStatus}', async ({ request }) => {
    const response = await request.${method.toLowerCase()}(endpoint, {
      headers: defaultHeaders,
      ${body ? 'data: validPayload,' : ''}
    });
    expect(response.status()).toBe(${happyStatus});
    const json = await response.json().catch(() => null);
    expect(json).toBeDefined();
  });

  test('TC-API-02: Rejects request without Authorization header with 401', async ({ request }) => {
    const { Authorization, authorization, ...unauthHeaders } = defaultHeaders as any;
    const response = await request.${method.toLowerCase()}(endpoint, {
      headers: unauthHeaders,
      ${body ? 'data: validPayload,' : ''}
    });
    expect([401, 403]).toContain(response.status());
  });

  ${
    body && bodyKeys.length > 0
      ? `test('TC-API-03: Rejects missing required field "${primaryField}" with 400', async ({ request }) => {
    const mutated = { ...validPayload };
    delete (mutated as any)['${primaryField}'];
    const response = await request.${method.toLowerCase()}(endpoint, {
      headers: defaultHeaders,
      data: mutated,
    });
    expect([400, 422]).toContain(response.status());
  });`
      : ''
  }

  test('TC-API-04: Meets latency SLA of 500ms', async ({ request }) => {
    const start = Date.now();
    const response = await request.${method.toLowerCase()}(endpoint, {
      headers: defaultHeaders,
      ${body ? 'data: validPayload,' : ''}
    });
    const duration = Date.now() - start;
    expect(response.ok()).toBeTruthy();
    expect(duration).toBeLessThan(500);
  });
});
`;

  return {
    method,
    endpoint,
    headers,
    body,
    hasAuth,
    scenarios,
    playwrightCode,
    testCases,
  };
}

