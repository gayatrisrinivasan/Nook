export type Kind = "income" | "expense";

export type Tag = {
  id: string;
  name: string;
  kind: Kind;
  color: string;
  is_salary: boolean;
  usage: number; // how many transactions use this tag
};
