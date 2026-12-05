export const getCurrentReportDate = (date: Date = new Date()): string =>
  date.toLocaleDateString('en-GB');
