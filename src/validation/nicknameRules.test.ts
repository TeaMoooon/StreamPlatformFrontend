import { FILE_EXTENSIONS, normalizeNickname, validateNickname } from './nicknameRules';
import {
  COMMON_PASSWORD_MESSAGE,
  passwordSchema,
  usernameOrEmailSchema,
  validationChangeProfile,
  validationRegist,
} from './validation';

describe('nickname rules', () => {
  test.each(['dr.dre', 'ab', '  asdcs ', '_pumba', 'игрок-1', 's1mple.cs'])('accepts %s', (value) => {
    expect(validateNickname(value)).toBeNull();
  });

  test.each([
    'a',
    ' a ',
    'a b',
    'ёжик',
    '.dre',
    'dre.',
    'dr..dre',
    'support',
    'Settings',
    'staff',
    'ivan.png',
    'live.m3u8',
    'user@mail',
  ])('rejects %s', (value) => {
    expect(validateNickname(value)).not.toBeNull();
  });

  test('limits length and normalizes', () => {
    expect(validateNickname('a'.repeat(51))).not.toBeNull();
    expect(validateNickname('a'.repeat(50))).toBeNull();
    expect(normalizeNickname('  Dr.Dre ')).toBe('dr.dre');
    expect(FILE_EXTENSIONS.size).toBe(55);
  });

  test('forms use the same rules', async () => {
    await expect(validationRegist.validateAt('username', { username: 'ivan.png' })).rejects.toThrow('Недопустимый ник');
    await expect(validationChangeProfile.validateAt('nickname', { nickname: 'staff' })).rejects.toThrow(
      'Данный ник уже используется'
    );
    await expect(validationChangeProfile.validateAt('nickname', { nickname: '' })).resolves.toBe('');
    await expect(usernameOrEmailSchema.validate('ab')).resolves.toBe('ab');
  });

  test('explains a common password', async () => {
    await expect(passwordSchema.validate('password123')).rejects.toThrow(COMMON_PASSWORD_MESSAGE);
  });
});
