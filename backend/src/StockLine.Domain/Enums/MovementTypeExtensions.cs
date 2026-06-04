using StockLine.Domain.Entities;

namespace StockLine.Domain.Enums;

public static class MovementTypeExtensions
{
  public static string MovementToFrenchLabel(this MovementType type)
  {
    return type switch
    {
      MovementType.Supply => "Approvisionnement",
      MovementType.Sale => "Vente",
      MovementType.Inventory => "Inventaire",
      _ => "Perte/Vol"
    };
  }
}
