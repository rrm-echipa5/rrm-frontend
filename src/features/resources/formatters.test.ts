import 'dayjs/locale/ro';

import { formatInterval } from '../maintenance/maintenanceForm';
import { formatDateTime, formatDayRange, formatTimeRange, formatWeekdayTime } from './formatters';

describe('formatDayRange', () => {
  // ICU scrie separatorul diferit (fără spații, cu spații înguste U+2009 sau `-`) în funcție de
  // versiune și de luni; rezultatul trebuie să fie mereu cu „ – ” și spații obișnuite.
  it.each([
    ['2026-11-09', '2026-11-13', '9 – 13 nov. 2026'],
    ['2026-11-30', '2026-12-04', '30 nov. – 4 dec. 2026'],
    ['2026-12-28', '2027-01-01', '28 dec. 2026 – 1 ian. 2027'],
  ])('%s - %s → „%s”', (start, end, expected) => {
    expect(formatDayRange(start, end)).toBe(expected);
  });
});

describe('anul în datele afișate (KAN-252)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-14T12:00:00+02:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('nu scrie anul pentru datele din anul curent', () => {
    expect(formatWeekdayTime('2026-12-18T10:00:00+02:00')).toBe('vineri, 18 decembrie, 10:00');
    expect(formatDateTime('2026-11-20T08:00:00+02:00')).toBe('20 noiembrie, 08:00');
  });

  it('scrie anul pentru datele din alt an', () => {
    expect(formatTimeRange('2027-01-11T10:00:00+02:00', '2027-01-11T11:00:00+02:00')).toBe(
      'luni, 11 ianuarie 2027, 10:00 – 11:00',
    );
    expect(formatWeekdayTime('2025-11-12T14:00:00+02:00')).toBe(
      'miercuri, 12 noiembrie 2025, 14:00',
    );
    expect(formatDateTime('2100-01-01T10:00:00+02:00')).toBe('1 ianuarie 2100, 10:00');
  });

  it('deosebește aceeași zi din ani diferiți', () => {
    expect(formatWeekdayTime('2026-01-01T10:00:00+02:00')).not.toBe(
      formatWeekdayTime('2027-01-01T10:00:00+02:00'),
    );
  });

  it('pune anul și în intervalele din ecranul de mentenanță', () => {
    expect(
      formatInterval({ start: '2026-12-17T10:00:00+02:00', end: '2026-12-17T12:00:00+02:00' }),
    ).toBe('Joi 17 Dec., 10:00 – 12:00');
    expect(
      formatInterval({ start: '2027-01-11T10:00:00+02:00', end: '2027-01-11T12:00:00+02:00' }),
    ).toBe('Lun 11 Ian. 2027, 10:00 – 12:00');
  });
});
