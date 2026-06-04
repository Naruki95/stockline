using StockLine.Domain.Entities;

namespace StockLine.Domain.Enums;

public static class ConditionTypeExtensions
{
  public static string ConditionToFrenchLabel(this PackagingCondition type)
  {
    return type switch
    {
      PackagingCondition.New => "Neuf",
      PackagingCondition.Refurbished => "Reconditionné",
      PackagingCondition.Unsellable => "Invendable",
      _ => "Non identifié"
    };
  }
}
