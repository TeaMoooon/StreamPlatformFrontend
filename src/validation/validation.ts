import * as Yup from 'yup';
import { isCommonPassword } from './commonPasswords';
import { NICKNAME_MAX_LENGTH, NICKNAME_MIN_LENGTH, validateNickname } from './nicknameRules';

const emailRegex =
  /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
const usernameRegex = new RegExp(`^[a-zA-Zа-яА-Я0-9_.-]{${NICKNAME_MIN_LENGTH},${NICKNAME_MAX_LENGTH}}$`);

export const PASSWORD_HINT = 'Минимум 8 символов, хотя бы одна буква и одна цифра';
export const COMMON_PASSWORD_MESSAGE = 'Этот пароль слишком распространённый и легкий';

// validate
export const passwordSchema = Yup.string()
  .required('Введите пароль')
  .min(8, 'Минимум 8 символов')
  .matches(/[A-Za-zА-Яа-я]/, 'Пароль должен содержать хотя бы одну букву')
  .matches(/\d/, 'Пароль должен содержать хотя бы одну цифру')
  .test('common-password', COMMON_PASSWORD_MESSAGE, (value) => !value || !isCommonPassword(value));

export const notEmptyStringSchema = Yup.string().required('Введите пароль');

export const usernameOrEmailSchema = Yup.string()
  .required('Введите логин или email')
  .test(
    'username-or-email',
    `Введите корректный email или логин (минимум ${NICKNAME_MIN_LENGTH} символа, без пробелов)`,
    (value) => {
      if (!value) return false;
      const trimmed = value.trim();
      return emailRegex.test(trimmed) || usernameRegex.test(trimmed);
    }
  );

const nicknameTest = function (this: Yup.TestContext, value?: string | null) {
  if (!value) return true;
  const error = validateNickname(value);
  return error ? this.createError({ message: error }) : true;
};

export const username = Yup.string().required('Введите логин').test('nickname', '', nicknameTest);

export const email = Yup.string()
  .required('Введите email')
  .test('email', 'Введите корректный email', (value) => {
    if (!value) return false;
    return emailRegex.test(value);
  });

const fileImage = Yup.mixed<File>()
  .nullable()
  .notRequired()
  .test('fileFormat', 'Неверный формат изображения', (value) => {
    if (!(value instanceof File)) return true;
    const type = value.type?.toLowerCase();
    if (!type) return false;
    return ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(type);
  })
  .test('fileSize', 'Файл слишком большой (макс. 5MB)', (value) => {
    if (!value) return true;
    return (value as File).size <= 5000000;
  });

// schemas
export const validationLogin = Yup.object({
  loginOrEmail: usernameOrEmailSchema,
  password: notEmptyStringSchema,
});

export const validationRegist = Yup.object({
  username: username,
  email: email,
  password: passwordSchema,
  confirmPassword: Yup.string()
    .required('Повторите пароль')
    .oneOf([Yup.ref('password')], 'Пароли не совпадают'),
});

export const validationChangeProfile = Yup.object({
  nickname: Yup.string().notRequired().test('nickname', '', nicknameTest),
  email: Yup.string()
    .nullable()
    .notRequired()
    .test('email', 'Введите корректный email', (value) => {
      if (!value) return true;
      return emailRegex.test(value);
    }),
  currentPassword: Yup.string()
    .nullable()
    .notRequired()
    .test('password', 'Минимум 8 символов, должна быть хотя бы одна буква и цифра', (value) => {
      if (!value) return true;
      return value.length >= 8 && /[A-Za-zА-Яа-я]/.test(value) && /\d/.test(value) && !isCommonPassword(value);
    }),
  newPassword: Yup.string()
    .nullable()
    .notRequired()
    .test('password', 'Минимум 8 символов, должна быть хотя бы одна буква и цифра', (value) => {
      if (!value) return true;
      return value.length >= 8 && /[A-Za-zА-Яа-я]/.test(value) && /\d/.test(value) && !isCommonPassword(value);
    }),
  profileDescription: Yup.string().max(500, 'Описание не может быть больше 500 символов').nullable().notRequired(),
  profileImage: fileImage,
  backgroundImage: fileImage,
  socialLinks: Yup.array().of(
    Yup.object().shape({
      platform: Yup.string(),
      url: Yup.string().url('Некорректная ссылка'),
    })
  ),
});

export const validationChangeCurrentStream = Yup.object({
  streamName: Yup.string().nullable(),
  category: Yup.number().nullable(),
  previewUrl: fileImage,
  tags: Yup.array().of(Yup.string().defined()).default([]).required(),
});
