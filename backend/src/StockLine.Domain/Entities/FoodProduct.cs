using StockLine.Domain.ValueObjects;

namespace StockLine.Domain.Entities;

public enum ConsumptionType { TakeAway, DineIn, Both }

public class FoodProduct : Product
{
  public DateTime ExpiryDate { get; private set; }
  public ConsumptionType Destination { get; private set; }

  public FoodProduct(Ean13 reference, string name, decimal priceExclTax, DateTime expiryDate, ConsumptionType destination)
      : base(reference, name, priceExclTax)
  {
    // Check if expiryDate is under the Actual Date => Error
    if (expiryDate < DateTime.UtcNow.Date) throw new ArgumentException("Expiry date cannot be in the past.");
    ExpiryDate = expiryDate;
    Destination = destination;
  }

  public override decimal TaxRate => Destination == ConsumptionType.TakeAway ? 5.5m : 10.0m;
}
