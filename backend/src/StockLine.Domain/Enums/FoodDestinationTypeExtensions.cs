using StockLine.Domain.Entities;

namespace StockLine.Domain.Enums;

public static class FoodDestinationTypeExtensions
{
  public static string FoodDestinationToFrenchLabel(this ConsumptionType type)
  {
    return type switch
    {
      ConsumptionType.TakeAway => "A emporter",
      ConsumptionType.DineIn => "Sur place",
      ConsumptionType.Both => "Les deux",
      _ => "consommation inconnue"
    };
  }
}
