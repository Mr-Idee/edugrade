import test from 'node:test';
import assert from 'node:assert/strict';
import {
  averageAvailableScores,
  getAssessmentComponentsForTerm,
  getTermSpecificComponentScore,
  moveSubjectInOrder,
  sortSubjectsByReportOrder
} from './reportCardCalculations.ts';

test('averageAvailableScores ignores terms with no scores but includes entered zero scores', () => {
  assert.equal(averageAvailableScores([80, null, undefined]), 80);
  assert.equal(averageAvailableScores([0, null]), 0);
  assert.equal(averageAvailableScores([null, undefined]), null);
});

test('sortSubjectsByReportOrder applies level order and leaves newly added subjects after ordered entries', () => {
  const subjects = [
    { id: 1, name: 'Math', code: 'MTH', category: 'CORE' as const, applicableLevel: 'BOTH' as const },
    { id: 2, name: 'English', code: 'ENG', category: 'CORE' as const, applicableLevel: 'JUNIOR' as const },
    { id: 3, name: 'Physics', code: 'PHY', category: 'CORE' as const, applicableLevel: 'SENIOR' as const }
  ];
  const order = { JUNIOR: [2, 1], SENIOR: [3] };

  assert.deepEqual(
    sortSubjectsByReportOrder(subjects.filter(subject => subject.applicableLevel !== 'SENIOR'), 'JUNIOR', order)
      .map(subject => subject.id),
    [2, 1]
  );
  assert.deepEqual(sortSubjectsByReportOrder(subjects, 'SENIOR', order).map(subject => subject.id), [3, 1, 2]);
});

test('getAssessmentComponentsForTerm selects only the chosen term or the shared first-term layout', () => {
  const components = [
    { id: 1, termId: 1, levelType: 'SENIOR' as const, name: 'Quiz', shortCode: 'QZ', maxScore: 3, weightOrder: 1 },
    { id: 2, termId: 2, levelType: 'SENIOR' as const, name: 'Quiz', shortCode: 'QZ', maxScore: 3, weightOrder: 1 },
    { id: 3, termId: 2, levelType: 'JUNIOR' as const, name: 'Quiz', shortCode: 'QZ', maxScore: 5, weightOrder: 1 }
  ];

  assert.deepEqual(getAssessmentComponentsForTerm(components, 'SENIOR', 2), [components[1]]);
  assert.deepEqual(getAssessmentComponentsForTerm(components, 'SENIOR', 3), [components[0]]);
  assert.deepEqual(getAssessmentComponentsForTerm(components, 'JUNIOR', 2), [components[2]]);
});

test('getTermSpecificComponentScore does not fall back to another term and keeps blank details blank', () => {
  const sharedTermOneComponent = {
    id: 1,
    termId: 1,
    levelType: 'SENIOR' as const,
    name: 'Quiz',
    shortCode: 'QZ',
    maxScore: 3,
    weightOrder: 1
  };
  const termTwoComponent = { ...sharedTermOneComponent, id: 2, termId: 2 };

  assert.equal(getTermSpecificComponentScore(sharedTermOneComponent, 2, undefined, 12), null);
  assert.equal(getTermSpecificComponentScore(sharedTermOneComponent, 2, { qz: 0 }, 12), 0);
  assert.equal(getTermSpecificComponentScore(sharedTermOneComponent, 2, { qz: 2 }, 12), 2);
  assert.equal(getTermSpecificComponentScore(termTwoComponent, 2, undefined, 1.5), 1.5);
  assert.equal(getTermSpecificComponentScore(sharedTermOneComponent, 1, undefined, 3), 3);
});

test('moveSubjectInOrder moves a dragged item to the drop target without losing other subjects', () => {
  assert.deepEqual(moveSubjectInOrder([1, 2, 3, 4], 1, 3), [2, 3, 1, 4]);
  assert.deepEqual(moveSubjectInOrder([1, 2, 3, 4], 3, 1), [3, 1, 2, 4]);
  assert.deepEqual(moveSubjectInOrder([1, 2], 9, 2), [1, 2]);
});
