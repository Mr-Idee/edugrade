import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSubjectScoresPdfTable } from './subjectScoresPdf.ts';
import { createSubjectScoresPdf } from './pdfGenerator.ts';

const params = {
  schoolName: 'Example School',
  sectionName: 'YEAR 7 DILIGENCE',
  sessionName: '2026/27',
  termName: 'SECOND',
  subjectName: 'English',
  levelType: 'JUNIOR' as const,
  teacherName: 'Ada Teacher',
  components: [
    { name: 'Quiz', shortCode: 'QZ', maxScore: 5 },
    { name: 'Classwork', shortCode: 'CW', maxScore: 5 },
    { name: 'Assignment', shortCode: 'ASS', maxScore: 5 },
    { name: 'Project', shortCode: 'PJ', maxScore: 5 },
    { name: 'Test', shortCode: 'TEST', maxScore: 20 }
  ],
  rows: [{
    fullName: 'Ada Student',
    firstCaComponentScores: [3, 4, 5, 3, 14],
    firstCaRawTotal: 29,
    secondCaComponentScores: [3, 3, 4, 3, 8],
    secondCaRawTotal: 21,
    ca1Score: 14.5,
    ca2Score: 10.5,
    examScore: 62,
    totalScore: 87,
    grade: 'B'
  }]
};

test('subject score PDF table groups both CAs, omits admission numbers, and includes the summary', () => {
  const table = buildSubjectScoresPdfTable(params);

  assert.deepEqual(table.headers, [
    'S/N',
    'STUDENT NAME',
    'QZ (5)',
    'CW (5)',
    'ASS (5)',
    'PJ (5)',
    'TEST (20)',
    'TOTAL (40)',
    'QZ (5)',
    'CW (5)',
    'ASS (5)',
    'PJ (5)',
    'TEST (20)',
    'TOTAL (40)',
    'CA1 (20)',
    'CA2 (20)',
    'EXAM (60)',
    'TOTAL (100)',
    'GRADE'
  ]);
  assert.deepEqual(table.groups, [
    { label: 'FIRST C.A.', startIndex: 2, columnCount: 6 },
    { label: 'SECOND C.A.', startIndex: 8, columnCount: 6 },
    { label: 'SUMMARY (JUNIOR SECONDARY)', startIndex: 14, columnCount: 5 }
  ]);
  assert.deepEqual(table.rows[0], [
    '1',
    'Ada Student',
    '3',
    '4',
    '5',
    '3',
    '14',
    '29',
    '3',
    '3',
    '4',
    '3',
    '8',
    '21',
    '14.5',
    '10.5',
    '62',
    '87',
    'B'
  ]);
  assert.equal(table.headers.includes('Admission No.'), false);
  assert.equal(table.rows[0].includes('ADM-001'), false);
});

test('senior subject score PDF uses senior CA and exam maxima without a project column', () => {
  const table = buildSubjectScoresPdfTable({
    ...params,
    levelType: 'SENIOR',
    components: [
      { name: 'Quiz', shortCode: 'QZ', maxScore: 3 },
      { name: 'Classwork', shortCode: 'CW', maxScore: 2 },
      { name: 'Assignment', shortCode: 'ASS', maxScore: 5 },
      { name: 'Test', shortCode: 'TEST', maxScore: 20 }
    ]
  });

  assert.deepEqual(table.headers, [
    'S/N',
    'STUDENT NAME',
    'QZ (3)',
    'CW (2)',
    'ASS (5)',
    'TEST (20)',
    'TOTAL (30)',
    'QZ (3)',
    'CW (2)',
    'ASS (5)',
    'TEST (20)',
    'TOTAL (30)',
    'CA1 (15)',
    'CA2 (15)',
    'EXAM (70)',
    'TOTAL (100)',
    'GRADE'
  ]);
  assert.equal(table.groups[2].label, 'SUMMARY (SENIOR SECONDARY)');
});

test('subject score PDF is generated as a landscape PDF with a page for the class roster', () => {
  const pdf = createSubjectScoresPdf(params);
  const output = pdf.output();

  assert.equal(pdf.internal.pageSize.getWidth() > pdf.internal.pageSize.getHeight(), true);
  assert.equal(pdf.getNumberOfPages(), 1);
  assert.equal(output.startsWith('%PDF-'), true);
  assert.ok(output.includes('Ada Teacher'));
  assert.ok(output.includes('FIRST C.A.'));
  assert.ok(output.includes('SECOND C.A.'));
});

test('subject score PDF repeats its table on additional roster pages', () => {
  const pdf = createSubjectScoresPdf({
    ...params,
    rows: Array.from({ length: 60 }, (_, index) => ({
      ...params.rows[0],
      fullName: `Student ${index + 1}`
    }))
  });

  assert.ok(pdf.getNumberOfPages() > 1);
});
