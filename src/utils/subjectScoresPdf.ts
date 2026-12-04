export interface SubjectScorePdfComponent {
  name: string;
  shortCode: string;
  maxScore: number;
}

export interface SubjectScorePdfRow {
  fullName: string;
  firstCaComponentScores: Array<number | null>;
  firstCaRawTotal: number | null;
  secondCaComponentScores: Array<number | null>;
  secondCaRawTotal: number | null;
  ca1Score: number | null;
  ca2Score: number | null;
  examScore: number | null;
  totalScore: number | null;
  grade: string;
}

export interface SubjectScoresPdfTable {
  headers: string[];
  groups: Array<{ label: string; startIndex: number; columnCount: number }>;
  rows: string[][];
}

function formatScore(score: number | null): string {
  return score === null ? '' : String(score);
}

export function buildSubjectScoresPdfTable(params: {
  levelType: 'JUNIOR' | 'SENIOR';
  components: SubjectScorePdfComponent[];
  rows: SubjectScorePdfRow[];
}): SubjectScoresPdfTable {
  const maxCa = params.components.reduce((total, component) => total + component.maxScore, 0);
  const maxTermCa = maxCa / 2;
  const maxExam = 100 - maxCa;
  const componentHeaders = params.components.map(
    component => `${component.shortCode.toUpperCase()} (${component.maxScore})`
  );
  const headers = [
    'S/N',
    'STUDENT NAME',
    ...componentHeaders,
    `TOTAL (${maxCa})`,
    ...componentHeaders,
    `TOTAL (${maxCa})`,
    `CA1 (${maxTermCa})`,
    `CA2 (${maxTermCa})`,
    `EXAM (${maxExam})`,
    'TOTAL (100)',
    'GRADE'
  ];
  const componentGroupSize = params.components.length + 1;
  const secondCaStart = 2 + componentGroupSize;
  const summaryStart = secondCaStart + componentGroupSize;

  return {
    headers,
    groups: [
      { label: 'FIRST C.A.', startIndex: 2, columnCount: componentGroupSize },
      { label: 'SECOND C.A.', startIndex: secondCaStart, columnCount: componentGroupSize },
      {
        label: `SUMMARY (${params.levelType} SECONDARY)`,
        startIndex: summaryStart,
        columnCount: 5
      }
    ],
    rows: params.rows.map((row, index) => [
      String(index + 1),
      row.fullName,
      ...row.firstCaComponentScores.map(formatScore),
      formatScore(row.firstCaRawTotal),
      ...row.secondCaComponentScores.map(formatScore),
      formatScore(row.secondCaRawTotal),
      formatScore(row.ca1Score),
      formatScore(row.ca2Score),
      formatScore(row.examScore),
      formatScore(row.totalScore),
      row.grade
    ])
  };
}
