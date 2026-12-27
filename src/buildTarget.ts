/** CRA inlines REACT_APP_* at build time. Unset means the combined `npm start` app. */
export const BUILD_TARGET = process.env.REACT_APP_BUILD_TARGET || 'combined';

export const isPublicBuild = BUILD_TARGET === 'public';
export const isStaffBuild = BUILD_TARGET === 'staff';
