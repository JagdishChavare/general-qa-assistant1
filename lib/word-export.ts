import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  HeadingLevel,
  BorderStyle,
  ShadingType,
} from 'docx';
import { RequirementAnalysis } from './ai-agent';

/**
 * Exports Requirement Analysis & QA Sizing to a styled Microsoft Word (.docx) proposal
 */
export async function exportEstimationToWord(
  analysis: RequirementAnalysis,
  requirementText: string,
  projectContext?: string
) {
  if (!analysis) return;

  const nowStr = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const primaryNavy = '1E3A8A';
  const slateDark = '0F172A';
  const slateMuted = '64748B';
  const tableHeaderBg = 'F1F5F9';
  const lightBlueBg = 'EFF6FF';
  const borderLight = 'E2E8F0';

  const cellBorder = {
    top: { style: BorderStyle.SINGLE, size: 1, color: borderLight },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: borderLight },
    left: { style: BorderStyle.SINGLE, size: 1, color: borderLight },
    right: { style: BorderStyle.SINGLE, size: 1, color: borderLight },
  };

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          // Header / Title
          new Paragraph({
            text: 'QA EFFORT ESTIMATION & TEST SIZING REPORT',
            heading: HeadingLevel.TITLE,
            alignment: AlignmentType.LEFT,
            spacing: { after: 120 },
            run: {
              color: primaryNavy,
              bold: true,
              size: 32, // 16pt
              font: 'Calibri',
            },
          }),

          new Paragraph({
            children: [
              new TextRun({
                text: 'Formal Test Sizing, Clarifications & Acceptance Matrix • General QA Assistant',
                italics: true,
                color: slateMuted,
                size: 20, // 10pt
                font: 'Calibri',
              }),
            ],
            spacing: { after: 240 },
          }),

          // Metadata Table
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 25, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, fill: lightBlueBg },
                    borders: cellBorder,
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Project / Workspace', bold: true, size: 19, font: 'Calibri' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    width: { size: 75, type: WidthType.PERCENTAGE },
                    borders: cellBorder,
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: projectContext || 'General QA Workspace', size: 19, font: 'Calibri' })],
                      }),
                    ],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, fill: lightBlueBg },
                    borders: cellBorder,
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Date Generated', bold: true, size: 19, font: 'Calibri' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    borders: cellBorder,
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: nowStr, size: 19, font: 'Calibri' })],
                      }),
                    ],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, fill: lightBlueBg },
                    borders: cellBorder,
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'Prepared By', bold: true, size: 19, font: 'Calibri' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    borders: cellBorder,
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: 'QA Engineering Agent (Antigravity QA Hub)', size: 19, font: 'Calibri' })],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { after: 240 } }),

          // Section 1: Executive Summary
          new Paragraph({
            text: '1. Executive QA Sizing Summary',
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 200, after: 120 },
            run: { color: primaryNavy, bold: true, size: 24, font: 'Calibri' },
          }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Metric', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Estimated Value', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Notes / Context', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Total QA Effort', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    borders: cellBorder,
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: `${analysis.roughEstimation.totalHoursMin} - ${analysis.roughEstimation.totalHoursMax} Hours`,
                            bold: true,
                            color: primaryNavy,
                            size: 20,
                            font: 'Calibri',
                          }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    borders: cellBorder,
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: `~${(analysis.roughEstimation.totalHoursMin / 8).toFixed(1)} to ${(analysis.roughEstimation.totalHoursMax / 8).toFixed(1)} Working Days (assuming 8h day)`,
                            size: 19,
                            font: 'Calibri',
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Agile Story Points', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    borders: cellBorder,
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: `${analysis.roughEstimation.storyPoints} SP`, bold: true, size: 19, font: 'Calibri' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Fibonacci scale estimation standard', size: 19, font: 'Calibri' })] })],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Overall Complexity', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    borders: cellBorder,
                    children: [
                      new Paragraph({
                        children: [new TextRun({ text: analysis.roughEstimation.complexity, bold: true, size: 19, font: 'Calibri' })],
                      }),
                    ],
                  }),
                  new TableCell({
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Based on state branching, third-party hooks, and boundary limits', size: 19, font: 'Calibri' })] })],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Estimated Test Scenarios', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    borders: cellBorder,
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: `${analysis.roughEstimation.estimatedTestCases.min} - ${analysis.roughEstimation.estimatedTestCases.max} Tests`,
                            size: 19,
                            font: 'Calibri',
                          }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Happy Path, Validation, Boundary, Edge & Security coverage', size: 19, font: 'Calibri' })] })],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Requirement Clarity & Testability', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    borders: cellBorder,
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: `Clarity: ${analysis.clarityScore}% | Testability: ${analysis.testabilityScore}%`,
                            size: 19,
                            font: 'Calibri',
                          }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Higher clarity reduces test design ambiguity and rework', size: 19, font: 'Calibri' })] })],
                  }),
                ],
              }),
            ],
          }),

          new Paragraph({ text: '', spacing: { after: 240 } }),

          // Section 2: Requirement Under Test
          new Paragraph({
            text: '2. Requirement Under Test',
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 200, after: 120 },
            run: { color: primaryNavy, bold: true, size: 24, font: 'Calibri' },
          }),

          new Paragraph({
            children: [
              new TextRun({
                text: `"${requirementText.trim()}"`,
                italics: true,
                size: 20,
                font: 'Calibri',
                color: slateDark,
              }),
            ],
            spacing: { after: 240 },
          }),

          // Section 3: Phase-by-Phase Breakdown
          new Paragraph({
            text: '3. Phase-by-Phase QA Effort Breakdown',
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 200, after: 120 },
            run: { color: primaryNavy, bold: true, size: 24, font: 'Calibri' },
          }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 30, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Phase / Activity', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    width: { size: 20, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Estimated Hours', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    width: { size: 50, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Scope & Key Tasks Covered', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                ],
              }),
              ...analysis.roughEstimation.breakdown.map((b) =>
                new TableRow({
                  children: [
                    new TableCell({
                      borders: cellBorder,
                      children: [new Paragraph({ children: [new TextRun({ text: b.phase, bold: true, size: 19, font: 'Calibri' })] })],
                    }),
                    new TableCell({
                      borders: cellBorder,
                      children: [new Paragraph({ children: [new TextRun({ text: b.hours, size: 19, font: 'Calibri' })] })],
                    }),
                    new TableCell({
                      borders: cellBorder,
                      children: [new Paragraph({ children: [new TextRun({ text: b.description, size: 19, font: 'Calibri' })] })],
                    }),
                  ],
                })
              ),
            ],
          }),

          new Paragraph({ text: '', spacing: { after: 240 } }),

          // Section 4: Clarification Questions
          new Paragraph({
            text: '4. Essential Clarifications to Resolve Before Sign-off',
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 200, after: 120 },
            run: { color: primaryNavy, bold: true, size: 24, font: 'Calibri' },
          }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 8, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: '#', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    width: { size: 22, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Category', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    width: { size: 45, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Question to Product / Dev', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    width: { size: 25, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'QA Impact / Rationale', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                ],
              }),
              ...analysis.clarificationsToAsk.map((q, idx) =>
                new TableRow({
                  children: [
                    new TableCell({
                      borders: cellBorder,
                      children: [new Paragraph({ children: [new TextRun({ text: String(idx + 1), size: 19, font: 'Calibri' })] })],
                    }),
                    new TableCell({
                      borders: cellBorder,
                      children: [
                        new Paragraph({
                          children: [
                            new TextRun({ text: q.category, bold: true, size: 18, font: 'Calibri' }),
                            new TextRun({ text: ` [${q.importance}]`, color: q.importance === 'Critical' ? 'DC2626' : 'D97706', size: 16, bold: true }),
                          ],
                        }),
                      ],
                    }),
                    new TableCell({
                      borders: cellBorder,
                      children: [new Paragraph({ children: [new TextRun({ text: q.question, size: 19, font: 'Calibri' })] })],
                    }),
                    new TableCell({
                      borders: cellBorder,
                      children: [new Paragraph({ children: [new TextRun({ text: q.reason, size: 18, italics: true, font: 'Calibri' })] })],
                    }),
                  ],
                })
              ),
            ],
          }),

          new Paragraph({ text: '', spacing: { after: 240 } }),

          // Section 5: Acceptance Criteria
          new Paragraph({
            text: '5. Acceptance Criteria Breakdown',
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 200, after: 120 },
            run: { color: primaryNavy, bold: true, size: 24, font: 'Calibri' },
          }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 15, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'ID', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    width: { size: 65, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Criterion', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    width: { size: 20, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Scope Type', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                ],
              }),
              ...analysis.acceptanceCriteria.map((ac) =>
                new TableRow({
                  children: [
                    new TableCell({
                      borders: cellBorder,
                      children: [new Paragraph({ children: [new TextRun({ text: ac.id, bold: true, size: 18, font: 'Calibri' })] })],
                    }),
                    new TableCell({
                      borders: cellBorder,
                      children: [new Paragraph({ children: [new TextRun({ text: ac.text, size: 19, font: 'Calibri' })] })],
                    }),
                    new TableCell({
                      borders: cellBorder,
                      children: [new Paragraph({ children: [new TextRun({ text: ac.type, size: 18, font: 'Calibri' })] })],
                    }),
                  ],
                })
              ),
            ],
          }),

          new Paragraph({ text: '', spacing: { after: 240 } }),

          // Section 6: Assumptions & Factors Considered
          new Paragraph({
            text: '6. Estimation Factors & Sizing Assumptions',
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 200, after: 120 },
            run: { color: primaryNavy, bold: true, size: 24, font: 'Calibri' },
          }),

          ...analysis.roughEstimation.estimationFactors.map(
            (factor, i) =>
              new Paragraph({
                bullet: { level: 0 },
                children: [
                  new TextRun({
                    text: factor,
                    size: 19,
                    font: 'Calibri',
                  }),
                ],
                spacing: { after: 80 },
              })
          ),

          new Paragraph({ text: '', spacing: { after: 300 } }),

          // Section 7: Approvals & Sign-Off Block
          new Paragraph({
            text: '7. Stakeholder Sign-Off & Approvals',
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 200, after: 120 },
            run: { color: primaryNavy, bold: true, size: 24, font: 'Calibri' },
          }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Role', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Reviewer Name', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Decision', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, fill: tableHeaderBg },
                    borders: cellBorder,
                    children: [new Paragraph({ children: [new TextRun({ text: 'Signature & Date', bold: true, size: 19, font: 'Calibri' })] })],
                  }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ borders: cellBorder, children: [new Paragraph({ children: [new TextRun({ text: 'QA Lead / Test Architect', size: 19, font: 'Calibri' })] })] }),
                  new TableCell({ borders: cellBorder, children: [new Paragraph({ text: '' })] }),
                  new TableCell({ borders: cellBorder, children: [new Paragraph({ children: [new TextRun({ text: '[ ] Approved  [ ] Needs Revision', size: 18, font: 'Calibri' })] })] }),
                  new TableCell({ borders: cellBorder, children: [new Paragraph({ text: '' })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ borders: cellBorder, children: [new Paragraph({ children: [new TextRun({ text: 'Product Manager (PM)', size: 19, font: 'Calibri' })] })] }),
                  new TableCell({ borders: cellBorder, children: [new Paragraph({ text: '' })] }),
                  new TableCell({ borders: cellBorder, children: [new Paragraph({ children: [new TextRun({ text: '[ ] Approved  [ ] Needs Revision', size: 18, font: 'Calibri' })] })] }),
                  new TableCell({ borders: cellBorder, children: [new Paragraph({ text: '' })] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ borders: cellBorder, children: [new Paragraph({ children: [new TextRun({ text: 'Engineering Lead / Tech Lead', size: 19, font: 'Calibri' })] })] }),
                  new TableCell({ borders: cellBorder, children: [new Paragraph({ text: '' })] }),
                  new TableCell({ borders: cellBorder, children: [new Paragraph({ children: [new TextRun({ text: '[ ] Approved  [ ] Needs Revision', size: 18, font: 'Calibri' })] })] }),
                  new TableCell({ borders: cellBorder, children: [new Paragraph({ text: '' })] }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const cleanPrefix = projectContext ? `${projectContext.replace(/[^a-zA-Z0-9_-]/g, '_')}_` : '';
  const filename = `${cleanPrefix}QA_Estimation_Report_${Date.now()}.docx`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

