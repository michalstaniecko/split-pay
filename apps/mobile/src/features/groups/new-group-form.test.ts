import { describe, expect, it } from 'vitest';
import {
  GROUP_COLORS,
  GROUP_EMOJIS,
  initialNewGroupDraft,
  type NewGroupDraft,
  parseLocalGroupDraft,
  parseNewGroupDraft,
  tripEndOpensOn,
  withTripSwitch,
  withTripStart,
} from './new-group-form';

const ID = '7f0c4f53-2a7e-4c55-9a5c-0b8f3a3f1b11';

const draft = (overrides: Partial<NewGroupDraft> = {}): NewGroupDraft => ({
  ...initialNewGroupDraft(),
  name: 'Mazury',
  ...overrides,
});

describe('new group form', () => {
  it('starts as a group without dates in PLN, with the first emoji and colour', () => {
    expect(initialNewGroupDraft()).toEqual({
      name: '',
      emoji: GROUP_EMOJIS[0],
      color: GROUP_COLORS[0],
      baseCurrency: 'PLN',
      hasDates: false,
      startDate: '',
      endDate: '',
    });
  });

  it('builds the create-group input', () => {
    const result = parseNewGroupDraft(draft({ name: '  Mazury ', emoji: '⛵', color: '#1E88E5', baseCurrency: 'EUR' }), ID);
    expect(result).toEqual({
      ok: true,
      value: {
        id: ID,
        name: 'Mazury',
        emoji: '⛵',
        color: '#1E88E5',
        baseCurrency: 'EUR',
        startDate: null,
        endDate: null,
      },
    });
  });

  it('sends dates only when the group is a trip', () => {
    const trip = parseNewGroupDraft(draft({ hasDates: true, startDate: '2026-07-10', endDate: '2026-07-14' }), ID);
    expect(trip).toMatchObject({ ok: true, value: { startDate: '2026-07-10', endDate: '2026-07-14' } });

    const noTrip = parseNewGroupDraft(draft({ hasDates: false, startDate: '2026-07-10', endDate: 'garbage' }), ID);
    expect(noTrip).toMatchObject({ ok: true, value: { startDate: null, endDate: null } });
  });

  it('reports a missing name', () => {
    expect(parseNewGroupDraft(draft({ name: '   ' }), ID)).toEqual({ ok: false, errors: ['name'] });
  });

  it('reports invalid, missing and reversed trip dates on the right field', () => {
    expect(parseNewGroupDraft(draft({ hasDates: true, startDate: '10.07.2026', endDate: '2026-07-14' }), ID)).toEqual({
      ok: false,
      errors: ['startDate'],
    });
    expect(parseNewGroupDraft(draft({ hasDates: true, startDate: '2026-07-10', endDate: '' }), ID)).toEqual({
      ok: false,
      errors: ['endDate'],
    });
    expect(parseNewGroupDraft(draft({ hasDates: true, startDate: '2026-07-15', endDate: '2026-07-14' }), ID)).toEqual({
      ok: false,
      errors: ['endDate'],
    });
  });

  it('reports several fields at once', () => {
    const result = parseNewGroupDraft(draft({ name: '', hasDates: true, startDate: '', endDate: '' }), ID);
    expect(result).toEqual({ ok: false, errors: ['name', 'startDate', 'endDate'] });
  });
});

describe('trip dates', () => {
  const trip = (startDate: string, endDate: string) => draft({ hasDates: true, startDate, endDate });

  it('sets the start and keeps an end that is not before it', () => {
    expect(withTripStart(trip('2026-07-01', '2026-07-14'), '2026-07-05')).toMatchObject({
      startDate: '2026-07-05',
      endDate: '2026-07-14',
    });
    expect(withTripStart(trip('', ''), '2026-07-05')).toMatchObject({ startDate: '2026-07-05', endDate: '' });
  });

  it('moves the end to the start when the start is moved past it', () => {
    expect(withTripStart(trip('2026-07-01', '2026-07-14'), '2026-07-20')).toMatchObject({
      startDate: '2026-07-20',
      endDate: '2026-07-20',
    });
  });

  it('starts both dates empty whenever the trip switch is turned on', () => {
    expect(withTripSwitch(draft(), true)).toMatchObject({ hasDates: true, startDate: '', endDate: '' });
    expect(withTripSwitch(trip('2026-07-01', '2026-07-14'), false)).toMatchObject({ hasDates: false });
    const reopened = withTripSwitch(withTripSwitch(trip('2026-07-01', '2026-07-14'), false), true);
    expect(reopened).toMatchObject({ hasDates: true, startDate: '', endDate: '' });
  });

  it('opens the end picker on the start, or on today before a start is picked', () => {
    expect(tripEndOpensOn(trip('2026-07-01', ''), '2026-05-10')).toBe('2026-07-01');
    expect(tripEndOpensOn(trip('', ''), '2026-05-10')).toBe('2026-05-10');
  });
});

describe('new local group form', () => {
  const ME = '7f0c4f53-2a7e-4c55-9a5c-0b8f3a3f1b12';
  const ANIA = '7f0c4f53-2a7e-4c55-9a5c-0b8f3a3f1b13';
  const BARTEK = '7f0c4f53-2a7e-4c55-9a5c-0b8f3a3f1b14';

  it('builds the local group with the device member and the people typed in, skipping empty rows', () => {
    const result = parseLocalGroupDraft(
      draft({ name: 'Pizza', baseCurrency: 'CZK', hasDates: true, startDate: '2026-07-10', endDate: '2026-07-14' }),
      ID,
      { id: ME, name: ' Michał ' },
      [
        { id: ANIA, name: 'Ania ' },
        { id: BARTEK, name: '  ' },
      ],
    );
    expect(result).toEqual({
      ok: true,
      value: {
        id: ID,
        name: 'Pizza',
        emoji: GROUP_EMOJIS[0],
        color: GROUP_COLORS[0],
        baseCurrency: 'CZK',
        deviceMember: { id: ME, displayName: 'Michał' },
        people: [{ id: ANIA, displayName: 'Ania' }],
      },
    });
  });

  it("reports a missing group name and the device member's name", () => {
    expect(parseLocalGroupDraft(draft({ name: '' }), ID, { id: ME, name: ' ' }, [])).toEqual({
      ok: false,
      errors: ['name', 'deviceMember'],
    });
  });

  it("reports a person's name longer than a member name may be", () => {
    const result = parseLocalGroupDraft(draft(), ID, { id: ME, name: 'Michał' }, [
      { id: ANIA, name: 'Ania' },
      { id: BARTEK, name: 'B'.repeat(61) },
    ]);
    expect(result).toEqual({ ok: false, errors: ['people'] });
  });

  it('accepts a person named with exactly the member name limit', () => {
    const result = parseLocalGroupDraft(draft(), ID, { id: ME, name: 'Michał' }, [{ id: ANIA, name: 'A'.repeat(60) }]);
    expect(result).toMatchObject({ ok: true, value: { people: [{ id: ANIA, displayName: 'A'.repeat(60) }] } });
  });
});
