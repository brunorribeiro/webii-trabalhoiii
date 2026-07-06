import { randomUUID } from "node:crypto";

export type TransactionType = "income" | "expense";
export type ExpenseStatus = "pending" | "paid";

export type TransactionProps = {
  id?: string;
  userId: string;
  categoryId: string;
  type: TransactionType;
  description: string;
  amount: number;
  occurredAt: Date;
  status?: ExpenseStatus | null;
  paidAt?: Date | null;
  createdAt?: Date;
};

export class Transaction {
  public readonly id: string;
  public readonly userId: string;
  public readonly categoryId: string;
  public readonly type: TransactionType;
  public readonly description: string;
  public readonly amount: number;
  public readonly occurredAt: Date;
  public readonly status: ExpenseStatus | null;
  public readonly paidAt: Date | null;
  public readonly createdAt: Date;

  private constructor(props: Required<TransactionProps>) {
    this.id = props.id;
    this.userId = props.userId;
    this.categoryId = props.categoryId;
    this.type = props.type;
    this.description = props.description;
    this.amount = props.amount;
    this.occurredAt = props.occurredAt;
    this.status = props.status;
    this.paidAt = props.paidAt;
    this.createdAt = props.createdAt;
  }

  public static create(props: TransactionProps): Transaction {
    const description = props.description.trim();

    if (description.length === 0) {
      throw new Error("Transaction description is required.");
    }

    if (!Number.isFinite(props.amount) || props.amount <= 0) {
      throw new Error("Transaction amount must be greater than zero.");
    }

    // Only expenses carry a payment status; incomes have no payable state.
    const status =
      props.status !== undefined
        ? props.status
        : props.type === "expense"
          ? "pending"
          : null;

    return new Transaction({
      id: props.id ?? randomUUID(),
      userId: props.userId,
      categoryId: props.categoryId,
      type: props.type,
      description,
      amount: props.amount,
      occurredAt: props.occurredAt,
      status,
      paidAt: props.paidAt ?? null,
      createdAt: props.createdAt ?? new Date()
    });
  }

  public markAsPaid(paidAt: Date = new Date()): Transaction {
    if (this.type !== "expense") {
      throw new Error("Only expenses can be marked as paid.");
    }

    return new Transaction({
      id: this.id,
      userId: this.userId,
      categoryId: this.categoryId,
      type: this.type,
      description: this.description,
      amount: this.amount,
      occurredAt: this.occurredAt,
      status: "paid",
      paidAt,
      createdAt: this.createdAt
    });
  }
}
