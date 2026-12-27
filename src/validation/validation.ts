import * as Yup from 'yup';
import { isCommonPassword } from './commonPasswords';

const emailRegex =
  /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
const usernameRegex = /^[a-zA-Zа-яА-Я0-9_.-]{6,}$/;

// validate
export const passwordSchema = Yup.string()
  .required('Введите пароль')
  .min(8, 'Минимум 8 символов')
  .matches(/[A-Za-zА-Яа-я]/, 'Пароль должен содержать хотя бы одну букву')
  .matches(/\d/, 'Пароль должен содержать хотя бы одну цифру')
  .test('common-password', 'Этот пароль слишком простой', (value) => !value || !isCommonPassword(value));

export const notEmptyStringSchema = Yup.string().required('Введите пароль');

export const usernameOrEmailSchema = Yup.string()
  .required('Введите логин или email')
  .test('username-or-email', 'Введите корректный email или логин (минимум 6 символа, без пробелов)', (value) => {
    if (!value) return false;
    return emailRegex.test(value) || usernameRegex.test(value);
  });

export const username = Yup.string().required('Введите логин').min(6, 'минимум 6 символов');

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
  nickname: Yup.string().notRequired().min(6, 'минимум 6 символов'),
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
