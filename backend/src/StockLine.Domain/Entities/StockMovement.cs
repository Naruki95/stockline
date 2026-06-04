namespace StockLine.Domain.Entities;

public enum MovementType { Supply, Sale, Inventory }

public class StockMovement
{
  public Guid Id { get; private init; }
  public MovementType Type { get; private init; }
  public int Quantity { get; private init; }
  public DateTime EventDate { get; private init; }

  public StockMovement(MovementType type, int quantity)
  {
    Id = Guid.NewGuid();
    Type = type;
    Quantity = quantity;
    EventDate = DateTime.UtcNow;
  }
}
