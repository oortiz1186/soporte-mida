export type Advisor = {
  id: string;
  user_id?: string | null;
  name: string;
  email?: string | null;
  role?: string | null;
  active?: boolean | null;
};