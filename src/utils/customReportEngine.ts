import type { CustomReportColumn, CustomReportTemplate, LevelType } from '../types';

interface CustomReportTermRecord {
  ca1Score?: number | null;
  ca2Score?: number | null;
  examScore?: number | null;
}

export function getCustomReportSectionIds(
  template: Pick<CustomReportTemplate, 'sectionId' | 'sectionIds'>,
  availableSectionIds?: readonly number[]
): number[] {
  const templateSectionIds = template.sectionIds?.length
    ? template.sectionIds
    : [template.sectionId];
  return availableSectionIds
    ? templateSectionIds.filter(sectionId => availableSectionIds.includes(sectionId))
    : [...templateSectionIds];
}

export function getCustomReportTemplatesForSection<T extends Pick<CustomReportTemplate, 'sectionId' | 'sectionIds'>>(
  templates: T[],
  sectionId: number
): T[] {
  return templates.filter(template => getCustomReportSectionIds(template).includes(sectionId));
}

export function getCustomReportTemplatesForAvailableSections<
  T extends Pick<CustomReportTemplate, 'sectionId' | 'sectionIds'>
>(
  templates: T[],
  availableSectionIds: readonly number[]
): T[] {
  return templates.filter(
    template => getCustomReportSectionIds(template, availableSectionIds).length > 0
  );
}

export function getCustomReportSubjects<T extends { id: number }>(
  template: Pick<CustomReportTemplate, 'selectedSubjectIds'>,
  availableSubjects: readonly T[]
): T[] {
  const subjectsById = new Map(availableSubjects.map(subject => [Number(subject.id), subject]));
  const seenIds = new Set<number>();
  return (template.selectedSubjectIds || []).flatMap(subjectId => {
    const id = Number(subjectId);
    const subject = subjectsById.get(id);
    if (!subject || seenIds.has(id)) return [];
    seenIds.add(id);
    return [subject];
  });
}

export function isCustomReportSubjectIncluded(
  levelType: LevelType,
  enrollment: { isIncluded: boolean } | undefined
): boolean {
  return levelType === 'JUNIOR' || enrollment === undefined || enrollment.isIncluded;
}

export interface CustomReportOverallTotals {
  columnSums: number[];
  columnCounts: number[];
  totalScore: number;
  scoredSubjectCount: number;
  totalPossible: number;
  averagePercentage: number | null;
}

export function calculateCustomReportOverallTotals(
  columns: readonly CustomReportColumn[],
  rows: readonly (readonly (number | null)[])[]
): CustomReportOverallTotals {
  const columnSums = columns.map(() => 0);
  const columnCounts = columns.map(() => 0);
  let totalScore = 0;
  let scoredSubjectCount = 0;

  rows.forEach(row => {
    let subjectTotal = 0;
    let hasScore = false;
    row.forEach((score, columnIndex) => {
      if (score === null || !Number.isFinite(score) || columnIndex >= columns.length) return;
      columnSums[columnIndex] += score;
      columnCounts[columnIndex] += 1;
      subjectTotal += score;
      hasScore = true;
    });
    if (hasScore) {
      totalScore += subjectTotal;
      scoredSubjectCount += 1;
    }
  });

  totalScore = Number(totalScore.toFixed(1));
  const maxPerSubject = columns.reduce(
    (total, column) => total + (Number(column.maxScore) || 0),
    0
  );
  const totalPossible = scoredSubjectCount * maxPerSubject;
  const averagePercentage =
    totalPossible > 0 ? Number(((totalScore / totalPossible) * 100).toFixed(1)) : null;

  return {
    columnSums: columnSums.map(sum => Number(sum.toFixed(1))),
    columnCounts,
    totalScore,
    scoredSubjectCount,
    totalPossible,
    averagePercentage
  };
}

export function resolveCustomReportColumnScore(
  column: CustomReportColumn,
  customScores: Record<string, number | null | undefined> | undefined,
  termRecord: CustomReportTermRecord | undefined
): number {
  let value: number | null | undefined;
  if (customScores && Object.prototype.hasOwnProperty.call(customScores, column.id)) {
    value = customScores[column.id];
  } else if (column.sourceKey === 'ca1') {
    value = termRecord?.ca1Score;
  } else if (column.sourceKey === 'ca2') {
    value = termRecord?.ca2Score;
  } else if (column.sourceKey === 'exam') {
    value = termRecord?.examScore;
  } else {
    value = column.defaultValue;
  }

  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return 0;
  return Number(Math.min(column.maxScore, Math.max(0, numericValue)).toFixed(1));
}

export function resolveCustomReportColumnEntryValue(
  column: CustomReportColumn,
  customScores: Record<string, number | null | undefined> | undefined,
  termRecord: CustomReportTermRecord | undefined
): number | '' {
  const hasSavedOverride = Boolean(
    customScores &&
    Object.prototype.hasOwnProperty.call(customScores, column.id) &&
    customScores[column.id] !== null &&
    customScores[column.id] !== undefined
  );
  if (column.sourceKey === 'custom' && !hasSavedOverride) return '';
  return resolveCustomReportColumnScore(column, customScores, termRecord);
}

export function mergeScopedCustomReportScores(
  existingScores: Record<string, unknown> | undefined,
  submittedScores: Record<string, unknown> | undefined,
  canEdit: (studentId: number, subjectId: number) => boolean
): Record<string, unknown> {
  const merged = { ...(existingScores || {}) };
  const incoming = submittedScores || {};
  const keys = new Set([...Object.keys(merged), ...Object.keys(incoming)]);
  for (const key of keys) {
    const match = /^(\d+)_(\d+)$/.exec(key);
    if (!match || !canEdit(Number(match[1]), Number(match[2]))) continue;
    if (Object.prototype.hasOwnProperty.call(incoming, key)) merged[key] = incoming[key];
    else delete merged[key];
  }
  return merged;
}
