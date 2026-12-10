import { expandHostMacros, getAckModalActionProps, isManuallySuppressed, localizeSeverityNames } from './utils';
import { ProblemDTO } from '../datasource/types';
import { getPanelLanguage, getPanelTexts, texts } from './localization';
import { DEFAULT_SEVERITY } from './types';

const createProblem = (overrides: Partial<ProblemDTO> = {}): ProblemDTO => ({
  eventid: '10',
  name: 'Test problem',
  timestamp: 1700000000,
  acknowledged: '0',
  suppressed: '0',
  manual_close: '1',
  actionCapabilities: { unacknowledge: true, suppress: true },
  ...overrides,
});

describe('getAckModalActionProps', () => {
  it('offers acknowledge and not unacknowledge for an unacknowledged problem', () => {
    const props = getAckModalActionProps(createProblem({ acknowledged: '0' }));
    expect(props.canAck).toBe(true);
    expect(props.canUnack).toBe(false);
  });

  it('offers unacknowledge and not acknowledge for an acknowledged problem', () => {
    const props = getAckModalActionProps(createProblem({ acknowledged: '1' }));
    expect(props.canAck).toBe(false);
    expect(props.canUnack).toBe(true);
  });

  it('offers suppress and not unsuppress for a problem which is not suppressed', () => {
    const props = getAckModalActionProps(createProblem({ suppressed: '0' }));
    expect(props.canSuppress).toBe(true);
    expect(props.canUnsuppress).toBe(false);
  });

  it('offers unsuppress and not suppress for a manually suppressed problem', () => {
    const props = getAckModalActionProps(
      createProblem({ suppressed: '1', suppression_data: [{ maintenanceid: '0', userid: '1', suppress_until: '0' }] })
    );
    expect(props.canSuppress).toBe(false);
    expect(props.canUnsuppress).toBe(true);
  });

  it('offers suppress and not unsuppress for a problem suppressed only by maintenance', () => {
    // Unsuppress can't end a maintenance, so it must not be offered
    const props = getAckModalActionProps(
      createProblem({
        suppressed: '1',
        suppression_data: [{ maintenanceid: '5', userid: '0', suppress_until: '1800000000' }],
      })
    );
    expect(props.canSuppress).toBe(true);
    expect(props.canUnsuppress).toBe(false);
  });

  it('offers unsuppress for a problem suppressed both by maintenance and manually', () => {
    const props = getAckModalActionProps(
      createProblem({
        suppressed: '1',
        suppression_data: [
          { maintenanceid: '5', userid: '0', suppress_until: '1800000000' },
          { maintenanceid: '0', userid: '1', suppress_until: '0' },
        ],
      })
    );
    expect(props.canSuppress).toBe(false);
    expect(props.canUnsuppress).toBe(true);
  });

  it('disables version-gated actions when the server does not support them', () => {
    const props = getAckModalActionProps(
      createProblem({
        acknowledged: '1',
        suppressed: '1',
        actionCapabilities: { unacknowledge: false, suppress: false },
      })
    );
    expect(props.canUnack).toBe(false);
    expect(props.canSuppress).toBe(false);
    expect(props.canUnsuppress).toBe(false);
  });

  it('disables version-gated actions when capabilities are missing entirely', () => {
    const props = getAckModalActionProps(createProblem({ acknowledged: '1', actionCapabilities: undefined }));
    expect(props.canUnack).toBe(false);
    expect(props.canSuppress).toBe(false);
  });

  it('maps manual_close to canClose', () => {
    expect(getAckModalActionProps(createProblem({ manual_close: '1' })).canClose).toBe(true);
    expect(getAckModalActionProps(createProblem({ manual_close: '0' })).canClose).toBe(false);
  });
});

describe('isManuallySuppressed', () => {
  it('is true when a suppression entry has a user', () => {
    expect(
      isManuallySuppressed(
        createProblem({ suppression_data: [{ maintenanceid: '0', userid: '1', suppress_until: '0' }] })
      )
    ).toBe(true);
  });

  it('is false for a maintenance suppression (userid 0)', () => {
    expect(
      isManuallySuppressed(
        createProblem({
          suppressed: '1',
          suppression_data: [{ maintenanceid: '5', userid: '0', suppress_until: '1800000000' }],
        })
      )
    ).toBe(false);
  });

  it('is false when suppression data is missing, even if suppressed is set', () => {
    expect(isManuallySuppressed(createProblem({ suppressed: '1', suppression_data: undefined }))).toBe(false);
    expect(isManuallySuppressed(createProblem({ suppressed: '1', suppression_data: [] }))).toBe(false);
  });
});

describe('localizeSeverityNames', () => {
  const saved = DEFAULT_SEVERITY.map((s) => ({ ...s, color: `custom-${s.priority}`, show: s.priority !== 0 }));

  it('replaces severity names with the selected language and keeps saved colors and visibility', () => {
    const result = localizeSeverityNames(saved, texts.fi);
    expect(result.map((s) => s.severity)).toEqual([
      'Tuntematon',
      'Informatiivinen',
      'Matala',
      'Keskitaso',
      'Vakava',
      'Kriittinen',
    ]);
    expect(result.map((s) => [s.color, s.show])).toEqual(saved.map((s) => [s.color, s.show]));
  });

  it('keeps saved names when the language is not available', () => {
    expect(localizeSeverityNames(saved, undefined)).toBe(saved);
  });
});

describe('expandHostMacros', () => {
  const hosts = [
    { hostid: '1', host: 'srv-01', name: 'Server 1' },
    { hostid: '2', host: 'srv-02', name: 'Server 2' },
  ];

  it('expands {HOST.HOST} and {HOST.NAME} from the first host in all supported fields', () => {
    const problem = {
      hosts,
      url: 'https://example.com/d/abc?var-host={HOST.HOST}',
      name: '{HOST.NAME} is down',
      description: '{HOST.NAME} is down',
      comments: 'Check {HOST.HOST} ({HOST.NAME}), then {HOST.HOST} again',
    } as ProblemDTO;

    expect(expandHostMacros(problem)).toMatchObject({
      url: 'https://example.com/d/abc?var-host=srv-01',
      name: 'Server 1 is down',
      description: 'Server 1 is down',
      comments: 'Check srv-01 (Server 1), then srv-01 again',
    });
    expect(problem.name).toBe('{HOST.NAME} is down');
  });

  it('inserts host values literally', () => {
    const problem = { hosts: [{ hostid: '1', host: 'a$&b', name: 'n' }], name: '{HOST.HOST}' } as ProblemDTO;
    expect(expandHostMacros(problem).name).toBe('a$&b');
  });

  it('leaves the problem unchanged when it has no hosts', () => {
    const problem = { hosts: [], name: '{HOST.NAME} is down' } as unknown as ProblemDTO;
    expect(expandHostMacros(problem).name).toBe('{HOST.NAME} is down');
  });
});

describe('getPanelLanguage', () => {
  afterEach(() => localStorage.removeItem('iiris_language'));

  it.each([
    ['en', 'en'],
    ['fi', 'fi'],
    ['de', 'fi'],
    [null, 'fi'],
  ])('uses %s from iiris_language as %s', (stored, expected) => {
    if (stored) {
      localStorage.setItem('iiris_language', stored);
    }
    expect(getPanelLanguage()).toBe(expected);
    expect(getPanelTexts()).toBe(texts[expected as 'fi' | 'en']);
  });
});
