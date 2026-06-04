using StockLine.Domain.ValueObjects;

namespace StockLine.Domain.Entities;

public enum PackagingCondition { New, Refurbished, Unsellable }

public class NonFoodProduct : Product
{
  public PackagingCondition Condition { get; private set; }

  public NonFoodProduct(Ean13 reference, string name, decimal priceExclTax, PackagingCondition condition)
      : base(reference, name, priceExclTax)
  {
    Condition = condition;
  }

  public override decimal TaxRate => 20.0m;
}
