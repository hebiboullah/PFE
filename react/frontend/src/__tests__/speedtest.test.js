import { rateLine } from '../components/SpeedTest';

test('rateLine classe les débits', () => {
  expect(rateLine(500)[0]).toBe('Excellent');
  expect(rateLine(80)[0]).toBe('Bon');
  expect(rateLine(20)[0]).toBe('Moyen');
  expect(rateLine(3)[0]).toBe('Faible');
});
