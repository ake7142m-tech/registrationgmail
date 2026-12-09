export type ExamblogRole = 'Teacher' | 'Student';

export interface ExamblogUser {
  username: string;
  password: string;
  fullName: string;
  role: ExamblogRole;
}

export const MOCK_ADMIN_SHEET: readonly ExamblogUser[] = [
  {
    username: 'teacher1',
    password: '1234',
    fullName: 'อาจารย์สมชาย ใจดี (Teacher)',
    role: 'Teacher',
  },
  {
    username: 'student1',
    password: '1234',
    fullName: 'นางสาวกัญญา เรียนดี (Student)',
    role: 'Student',
  },
];

export function authenticateUser(
  username: string,
  password: string,
  sheet: readonly ExamblogUser[] = MOCK_ADMIN_SHEET
): ExamblogUser | null {
  const cleanUser = username.trim();
  const cleanPass = password.trim();
  if (!cleanUser || !cleanPass) {
    return null;
  }

  const matched = sheet.find(
    (entry) => entry.username === cleanUser && entry.password === cleanPass
  );
  return matched ?? null;
}

export function mockLoginData(
  credentials: { username: string; password: string },
  delayMs = 700
): Promise<ExamblogUser | null> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(authenticateUser(credentials.username, credentials.password));
    }, delayMs);
  });
}
