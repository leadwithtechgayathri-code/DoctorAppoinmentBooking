
export class User {
  id!: string;
  email!: string;
  role!: UserRole;
  name!: string;
  token?: string;
  profileImage?: string;
  phone?: string;
  department?: string;
  status?: string;
  mustChangePassword?: boolean;
  createdAt?: string;
}

export enum UserRole {
  ADMIN = 'ADMIN',
  DOCTOR = 'DOCTOR',
  PATIENT = 'PATIENT'
}
