using StockLine.Domain.ValueObjects;

namespace StockLine.Domain.Entities;

public abstract class Product
{
  public Ean13 Reference { get; private set; }
  public string Name { get; private set; }
  public decimal PriceExclTax { get; private set; }
  public abstract decimal TaxRate { get; }
  public decimal PriceInclTax => PriceExclTax * (1 + TaxRate / 100);

  private readonly List<StockMovement> _movements = new();
  public IReadOnlyCollection<StockMovement> Movements => _movements.AsReadOnly();

  protected Product(Ean13 reference, string name, decimal priceExclTax)
  {
    Reference = reference ?? throw new ArgumentNullException(nameof(reference));
    UpdateDetails(name, priceExclTax);
  }

  public void UpdateDetails(string name, decimal priceExclTax)
  {
    if (string.IsNullOrWhiteSpace(name)) throw new ArgumentException("Product name cannot be empty.");
    if (priceExclTax < 0) throw new ArgumentException("Price excluding tax cannot be negative.");
    Name = name;
    PriceExclTax = priceExclTax;
  }

  // Supply Quantity
  public void RecordSupply(int quantity)
  {
    if (quantity <= 0) throw new ArgumentException("Supplied quantity must be greater than 0.");
    _movements.Add(new StockMovement(MovementType.Supply, quantity));
  }

  // Sell Quantity, not Used, In Case
  public void RecordSale(int quantity)
  {
    if (quantity <= 0) throw new ArgumentException("Sold quantity must be greater than 0.");
    _movements.Add(new StockMovement(MovementType.Sale, -quantity));
  }

  // Inventory checking
  public void RecordInventory(int actualQuantity)
  {
    if (actualQuantity < 0) throw new ArgumentException("Inventory count cannot be negative.");
    _movements.Add(new StockMovement(MovementType.Inventory, actualQuantity));
  }

  // Calculate Product Current stock
  public int GetCurrentStock()
  {
    // Searching for the last MovementStock with the status Inventory
    var lastInventory = _movements
        .Where(m => m.Type == MovementType.Inventory)
        .OrderByDescending(m => m.EventDate)
        .FirstOrDefault();

    // If None founded, Summ all Supply and Sell together
    if (lastInventory == null)
    {
      return _movements.Sum(m => m.Quantity);
    }

    // Sum all movement since last Inventory
    var stockSinceInventory = _movements
        .Where(m => m.EventDate > lastInventory.EventDate && m.Type != MovementType.Inventory)
        .Sum(m => m.Quantity);

    return lastInventory.Quantity + stockSinceInventory;
  }
}
