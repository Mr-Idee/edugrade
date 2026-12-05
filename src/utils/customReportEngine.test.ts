import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCustomReportOverallTotals,
  getCustomReportSubjects,
  getCustomReportSectionIds,
  getCustomReportTemplatesForAvailableSections,
  getCustomReportTemplatesForSection,
  isCustomReportSubjectIncluded,
  mergeScopedCustomReportScores,
  resolveCustomReportColumnEntryValue,
  resolveCustomReportColumnScore
} from './customReportEngine.ts';

test('custom report classes are restricted to explicitly configured sections', () => {
  const template = { sectionId: 2, sectionIds: [2, 4] };
  assert.deepEqual(getCustomReportSectionIds(template, [2, 3, 4]), [2, 4]);
  assert.deepEqual(getCustomReportSectionIds(template, [3]), []);
  assert.deepEqual(getCustomReportSectionIds({ sectionId: 5, sectionIds: [] }), [5]);
});

test('custom report templates are scoped to their configured class', () => {
  const templates = [
    { id: 'report-a', sectionId: 2, sectionIds: [2, 4] },
    { id: 'report-b', sectionId: 3, sectionIds: [3] }
  ];
  assert.deepEqual(
    getCustomReportTemplatesForSection(templates, 4).map(template => template.id),
    ['report-a']
  );
  assert.deepEqual(
    getCustomReportTemplatesForSection(templates, 3).map(template => template.id),
    ['report-b']
  );
});

test('score-entry report selector can choose any saved sheet with an existing assigned class', () => {
  const templates = [
    { id: 'report-a', sectionId: 2, sectionIds: [2, 4] },
    { id: 'report-b', sectionId: 3, sectionIds: [3] },
    { id: 'stale-report', sectionId: 9, sectionIds: [9] }
  ];
  assert.deepEqual(
    getCustomReportTemplatesForAvailableSections(templates, [2, 3, 4])
      .map(template => template.id),
    ['report-a', 'report-b']
  );
});

test('custom report subjects follow only the configured subject IDs and their configured order', () => {
  const availableSubjects = [
    { id: 1, name: 'Maths' },
    { id: 2, name: 'English' },
    { id: 3, name: 'Further Maths' }
  ];
  assert.deepEqual(
    getCustomReportSubjects({ selectedSubjectIds: [2, 1, 2, 9] }, availableSubjects),
    [availableSubjects[1], availableSubjects[0]]
  );
  assert.deepEqual(getCustomReportSubjects({ selectedSubjectIds: [] }, availableSubjects), []);
});

test('custom report subject inclusion matches the official student matrix rules', () => {
  assert.equal(isCustomReportSubjectIncluded('SENIOR', { isIncluded: false }), false);
  assert.equal(isCustomReportSubjectIncluded('SENIOR', { isIncluded: true }), true);
  assert.equal(isCustomReportSubjectIncluded('SENIOR', undefined), true);
  assert.equal(isCustomReportSubjectIncluded('JUNIOR', { isIncluded: false }), true);
});

test('custom report totals sum entered scores and average only subjects with scores', () => {
  const columns = [
    { id: 'ca', header: 'CA', maxScore: 20, sourceKey: 'custom' as const },
    { id: 'exam', header: 'Exam', maxScore: 80, sourceKey: 'custom' as const }
  ];
  assert.deepEqual(
    calculateCustomReportOverallTotals(columns, [[10, 60], [null, 40], [null, null]]),
    {
      columnSums: [10, 100],
      columnCounts: [1, 2],
      totalScore: 110,
      scoredSubjectCount: 2,
      totalPossible: 200,
      averagePercentage: 55
    }
  );
});

test('custom report score uses a saved override before its configured source', () => {
  const column = { id: 'exam', header: 'Exam', maxScore: 60, sourceKey: 'exam' as const };
  assert.equal(
    resolveCustomReportColumnScore(column, { exam: 42 }, { examScore: 55 }),
    42
  );
});

test('custom report score falls back to the configured term source and clamps to the column maximum', () => {
  const column = { id: 'ca1', header: 'First CA', maxScore: 20, sourceKey: 'ca1' as const };
  assert.equal(resolveCustomReportColumnScore(column, undefined, { ca1Score: 25 }), 20);
});

test('custom report score uses the configured default when no override or source exists', () => {
  const column = { id: 'project', header: 'Project', maxScore: 10, sourceKey: 'custom' as const, defaultValue: 3 };
  assert.equal(resolveCustomReportColumnScore(column, undefined, undefined), 3);
  assert.equal(resolveCustomReportColumnScore({ ...column, defaultValue: undefined }, undefined, undefined), 0);
});

test('custom report custom-entry columns stay blank until a score is entered', () => {
  const column = {
    id: 'project',
    header: 'Project',
    maxScore: 10,
    sourceKey: 'custom' as const,
    defaultValue: 0
  };
  assert.equal(resolveCustomReportColumnEntryValue(column, undefined, undefined), '');
  assert.equal(resolveCustomReportColumnEntryValue(column, { project: 0 }, undefined), 0);
  assert.equal(
    resolveCustomReportColumnEntryValue(
      { ...column, sourceKey: 'ca1' },
      undefined,
      { ca1Score: 12 }
    ),
    10
  );
});

test('scoped custom report score updates preserve and reject out-of-scope records', () => {
  const merged = mergeScopedCustomReportScores(
    {
      '10_3': { colA: 5 },
      '20_3': { colA: 6 },
      '10_4': { colA: 14 },
      malformed: { colA: 9 }
    },
    {
      '10_3': { colA: 8 },
      '20_3': { colA: 10 },
      '30_3': { colA: 12 },
      '10_4': { colA: 14 }
    },
    (studentId, subjectId) => studentId === 10 && subjectId === 3
  );
  assert.deepEqual(merged, {
    '10_3': { colA: 8 },
    '20_3': { colA: 6 },
    '10_4': { colA: 14 },
    malformed: { colA: 9 }
  });
});
