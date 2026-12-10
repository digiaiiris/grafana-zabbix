import { ProblemDTO } from '../../../datasource/types';
import { AlertFilters, filterAlertProblems } from './AlertList';

const problem = (overrides: Partial<ProblemDTO>): ProblemDTO =>
  ({ description: '', comments: '', severity: '3', timestamp: 0, hosts: [], tags: [], ...overrides }) as ProblemDTO;

const noFilters: AlertFilters = {
  textFilter: '',
  priorityFilter: -1,
  categoryFilter: 'all',
  hideAlertsInMaintenance: false,
  hideAlertsWithTestTag: false,
  sortOption: 'lastchange',
};

describe('filterAlertProblems', () => {
  const disk = problem({ eventid: '1', description: 'Disk full', severity: '2', timestamp: 30, opdata: 'Storage' });
  const cpu = problem({
    eventid: '2',
    description: 'High load',
    comments: 'CPU usage is high',
    severity: '4',
    timestamp: 10,
    hosts: [{ hostid: '1', maintenance_status: '1' } as any],
  });
  const test = problem({
    eventid: '3',
    description: 'Ping',
    severity: '5',
    timestamp: 20,
    tags: [{ tag: 'test' } as any],
  });
  const ids = (problems: ProblemDTO[]) => problems.map((p) => p.eventid);

  it('sorts by start time or by priority', () => {
    expect(ids(filterAlertProblems([disk, cpu, test], noFilters))).toEqual(['1', '3', '2']);
    expect(ids(filterAlertProblems([disk, cpu, test], { ...noFilters, sortOption: 'priority' }))).toEqual([
      '3',
      '2',
      '1',
    ]);
  });

  it('filters by text in the description or comments, case-insensitively', () => {
    expect(ids(filterAlertProblems([disk, cpu, test], { ...noFilters, textFilter: 'cpu' }))).toEqual(['2']);
  });

  it('filters by priority and category', () => {
    expect(ids(filterAlertProblems([disk, cpu, test], { ...noFilters, priorityFilter: 4 }))).toEqual(['2']);
    expect(ids(filterAlertProblems([disk, cpu, test], { ...noFilters, categoryFilter: 'Storage' }))).toEqual(['1']);
  });

  it('hides alerts in maintenance and test alerts', () => {
    const filters = { ...noFilters, hideAlertsInMaintenance: true, hideAlertsWithTestTag: true };
    expect(ids(filterAlertProblems([disk, cpu, test], filters))).toEqual(['1']);
  });

  it('handles problems without description, comments, hosts or tags', () => {
    const bare = { eventid: '4', severity: '1', timestamp: 0 } as ProblemDTO;
    expect(ids(filterAlertProblems([bare], { ...noFilters, textFilter: 'x' }))).toEqual([]);
    expect(ids(filterAlertProblems([bare], { ...noFilters, hideAlertsInMaintenance: true }))).toEqual(['4']);
  });
});
