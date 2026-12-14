import { formatList, parseList } from './settingLabels';

describe('parseList', () => {
  it.each([
    ['24, 1', [24, 1]],
    ['5,15,60', [5, 15, 60]],
    [' 7 ', [7]],
  ])('citește „%s”', (text, expected) => {
    expect(parseList(text)).toEqual(expected);
  });

  it.each(['', '24,', '0', '-1', '1.5', 'a, 2', '24 1'])('respinge „%s”', (text) => {
    expect(parseList(text)).toBeNull();
  });

  it('formatează lista cu virgulă și spațiu', () => {
    expect(formatList([24, 1])).toBe('24, 1');
  });
});
