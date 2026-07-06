import { randomUUID } from "node:crypto";

export type UserProps = {
  id?: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt?: Date;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class User {
  public readonly id: string;
  public readonly name: string;
  public readonly email: string;
  public readonly passwordHash: string;
  public readonly createdAt: Date;

  private constructor(props: Required<UserProps>) {
    this.id = props.id;
    this.name = props.name;
    this.email = props.email;
    this.passwordHash = props.passwordHash;
    this.createdAt = props.createdAt;
  }

  public static create(props: UserProps): User {
    const name = props.name.trim();

    if (name.length === 0) {
      throw new Error("User name is required.");
    }

    const email = props.email.trim().toLowerCase();

    if (!EMAIL_PATTERN.test(email)) {
      throw new Error("A valid user email is required.");
    }

    return new User({
      id: props.id ?? randomUUID(),
      name,
      email,
      passwordHash: props.passwordHash,
      createdAt: props.createdAt ?? new Date()
    });
  }
}
