import type { CategoryRepository } from "../../../categories/domain/repositories/CategoryRepository.js";
import type { TransactionRepository } from "../../../transactions/domain/repositories/TransactionRepository.js";

export type GetCategorySummaryInput = {
  userId: string;
  month: number;
  year: number;
};

export type CategorySummaryItem = {
  categoryId: string;
  categoryName: string;
  total: number;
};

export class GetCategorySummaryUseCase {
  constructor(
    private readonly transactionRepository: TransactionRepository,
    private readonly categoryRepository: CategoryRepository
  ) {}

  public async execute(input: GetCategorySummaryInput): Promise<CategorySummaryItem[]> {
    const [categories, transactions] = await Promise.all([
      this.categoryRepository.listByUserId(input.userId),
      this.transactionRepository.listByUserId(input.userId, {
        month: input.month,
        year: input.year
      })
    ]);

    const totalsByCategory = new Map<string, number>();

    for (const transaction of transactions) {
      const currentTotal = totalsByCategory.get(transaction.categoryId) ?? 0;
      totalsByCategory.set(transaction.categoryId, currentTotal + transaction.amount);
    }

    // Preserve the user's category order and skip categories without activity in the period.
    return categories.flatMap((category) => {
      const total = totalsByCategory.get(category.id);

      if (total === undefined) {
        return [];
      }

      return [{ categoryId: category.id, categoryName: category.name, total }];
    });
  }
}
