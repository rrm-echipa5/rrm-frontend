import dayjs from 'dayjs';

import type { MaintenanceBlock } from '../../api/types';
import { EMPTY_FORM, fromBlock, toRequest, validate } from './maintenanceForm';
import { previewSlots } from './previewSlots';

const FILLED = {
  ...EMPTY_FORM,
  start: '2027-03-10 08:00:00',
  end: '2027-03-10 18:00:00',
  reason: 'Calibrarea laserului.',
};

describe('formularul de mentenanță', () => {
  it('cere începutul, sfârșitul (sau durata nedeterminată) și motivul', () => {
    expect(validate(EMPTY_FORM)).toEqual({
      start: 'Alege începutul.',
      end: 'Alege sfârșitul sau bifează durata nedeterminată.',
      reason: 'Motivul trebuie să aibă cel puțin 3 caractere.',
    });
    expect(validate({ ...FILLED, end: '2027-03-10 07:00:00' })).toEqual({
      end: 'Sfârșitul trebuie să fie după început.',
    });
    expect(validate({ ...FILLED, end: null, indefinite: true })).toEqual({});
  });

  it('trimite datele cu fusul orar local, iar durata nedeterminată fără sfârșit', () => {
    expect(toRequest(EMPTY_FORM)).toBeNull();
    expect(toRequest(FILLED)).toEqual({
      workType: 'MAINTENANCE',
      start: dayjs('2027-03-10 08:00:00').format(),
      end: dayjs('2027-03-10 18:00:00').format(),
      reason: 'Calibrarea laserului.',
      notifyByEmail: true,
    });
    expect(
      toRequest({ ...FILLED, indefinite: true, inProgressHandling: 'INTERRUPT' }),
    ).toMatchObject({ end: null, inProgressHandling: 'INTERRUPT' });
  });

  it('pornește de la o blocare existentă, cu sfârșitul ales la extindere', () => {
    const block: MaintenanceBlock = {
      id: 31,
      resource: { id: 7, name: 'Microscop electronic SEM' },
      workType: 'CALIBRATION',
      start: '2027-03-10T06:00:00Z',
      end: '2027-03-10T16:00:00Z',
      reason: 'Calibrarea anuală.',
      status: 'SCHEDULED',
      createdBy: { id: 4, name: 'Mihai Ionescu' },
      createdAt: '2027-03-01T08:00:00Z',
    };

    expect(fromBlock(block)).toMatchObject({
      workType: 'CALIBRATION',
      start: dayjs('2027-03-10T06:00:00Z').format('YYYY-MM-DD HH:mm:ss'),
      indefinite: false,
      reason: 'Calibrarea anuală.',
    });
    expect(fromBlock(block, null)).toMatchObject({ end: null, indefinite: true });
  });
});

describe('previzualizarea în calendar', () => {
  it('marchează ca anulate orele care ating o rezervare afectată', () => {
    const affected = [
      {
        id: 1,
        requester: { id: 3, name: 'Ana Popescu' },
        project: { id: 2, title: 'Filme subțiri de ZnO' },
        start: dayjs('2027-03-10 09:00').format(),
        end: dayjs('2027-03-10 11:00').format(),
        status: 'CONFIRMED' as const,
      },
    ];

    const slots = previewSlots(
      dayjs('2027-03-10 08:00').format(),
      dayjs('2027-03-10 13:00').format(),
      affected,
    );

    expect(slots.map((slot) => [slot.start.format('HH:mm'), slot.cancelled])).toEqual([
      ['08:00', false],
      ['09:00', true],
      ['10:00', true],
      ['11:00', false],
      ['12:00', false],
    ]);
  });

  it('arată cel mult 10 ore, și pentru o durată nedeterminată', () => {
    expect(previewSlots(dayjs('2027-03-10 08:00').format(), null, [])).toHaveLength(10);
  });
});
