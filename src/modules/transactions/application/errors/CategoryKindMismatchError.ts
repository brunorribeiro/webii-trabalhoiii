export class CategoryKindMismatchError extends Error {
  constructor() {
    super("Transaction type must match the category kind.");
    this.name = "CategoryKindMismatchError";
  }
}
