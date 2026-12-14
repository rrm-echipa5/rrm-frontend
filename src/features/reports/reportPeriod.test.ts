import dayjs from 'dayjs';

import { customPeriod, periodLabel, presetPeriod } from './reportPeriod';
import { exportReport, reportQuery } from './reportsApi';

// Testele rulează în fusul orar Europe/Bucharest (vite.config.ts): noiembrie e în ora de iarnă.
const NOW = dayjs('2026-11-18T15:30:00');

describe('presetPeriod', () => {
  it('luna curentă: de la 1 noiembrie 00:00 până la 1 decembrie, în ora locală', () => {
    expect(presetPeriod('currentMonth', NOW)).toEqual({
      from: '2026-11-01T00:00:00+02:00',
      to: '2026-12-01T00:00:00+02:00',
    });
  });

  it('ultimele 3 luni includ luna curentă și trec peste schimbarea orei', () => {
    expect(presetPeriod('lastThreeMonths', NOW)).toEqual({
      from: '2026-09-01T00:00:00+03:00',
      to: '2026-12-01T00:00:00+02:00',
    });
  });

  it('în ianuarie, ultimele 3 luni încep în anul trecut', () => {
    expect(presetPeriod('lastThreeMonths', dayjs('2027-01-05T09:00:00')).from).toBe(
      '2026-11-01T00:00:00+02:00',
    );
  });
});

describe('customPeriod', () => {
  it('include ultima zi aleasă: intervalul se termină a doua zi la 00:00', () => {
    expect(customPeriod(['2026-11-02', '2026-11-08'])).toEqual({
      from: '2026-11-02T00:00:00+02:00',
      to: '2026-11-09T00:00:00+02:00',
    });
  });

  it('o singură zi aleasă de două ori dă 24 de ore', () => {
    expect(customPeriod(['2026-11-02', '2026-11-02'])?.to).toBe('2026-11-03T00:00:00+02:00');
  });

  it('așteaptă ambele zile', () => {
    expect(customPeriod([null, null])).toBeNull();
    expect(customPeriod(['2026-11-02', null])).toBeNull();
  });

  it('respinge intervalele mai lungi de 12 luni (366 de zile), ca backend-ul', () => {
    expect(customPeriod(['2026-01-01', '2027-01-01'])).not.toBeNull();
    expect(customPeriod(['2026-01-01', '2027-01-02'])).toBeNull();
  });

  it('respinge intervalul inversat', () => {
    expect(customPeriod(['2026-11-08', '2026-11-02'])).toBeNull();
  });
});

describe('periodLabel', () => {
  it('arată ultima zi inclusă, nu ziua de după', () => {
    expect(periodLabel(presetPeriod('currentMonth', NOW))).toBe('01.11.2026 – 30.11.2026');
  });
});

describe('reportQuery', () => {
  const period = presetPeriod('currentMonth', NOW);

  it('codifică fusul orar: „+” ajunge la server ca %2B, nu ca spațiu', () => {
    const query = reportQuery(period);
    expect(query).toBe(
      'from=2026-11-01T00%3A00%3A00%2B02%3A00&to=2026-12-01T00%3A00%3A00%2B02%3A00',
    );
    expect(new URLSearchParams(query).get('from')).toBe(period.from);
  });

  it('adaugă categoria și formatul doar când există', () => {
    const query = new URLSearchParams(reportQuery(period, { categoryId: 2 }, 'xlsx'));
    expect(query.get('categoryId')).toBe('2');
    expect(query.get('format')).toBe('xlsx');
    expect(new URLSearchParams(reportQuery(period, {})).has('categoryId')).toBe(false);
  });
});

describe('exportReport', () => {
  it('orele pe proiecte nu primesc filtrul de categorie, pe care backend-ul nu îl are', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('x', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const file = await exportReport('project-hours', 'pdf', presetPeriod('currentMonth', NOW), {
      categoryId: 2,
    });

    const url = String(fetchMock.mock.calls[0]?.[0]);
    expect(url).toContain('/api/reports/project-hours?');
    expect(url).toContain('format=pdf');
    expect(url).not.toContain('categoryId');
    expect(file.filename).toBe('rrm-project-hours.pdf');
  });
});
