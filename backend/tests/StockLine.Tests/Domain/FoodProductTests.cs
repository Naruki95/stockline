using System;
using Xunit;
using FluentAssertions;
using StockLine.Domain.Entities;
using StockLine.Domain.ValueObjects;

namespace StockLine.Tests.Domain;

public class FoodProductTests
{
  // Règle métier : On ne peut pas créer un produit alimentaire périmé
  [Fact]
  public void Constructor_WithPastExpiryDate_ShouldThrowArgumentException()
  {
    // Arrange
    var validEan = Ean13.Create("1111111111111");
    var pastDate = DateTime.UtcNow.Date.AddDays(-1);

    // Act
    Action act = () => new FoodProduct(validEan, "Lait", 1.00m, pastDate, ConsumptionType.TakeAway);

    // Assert
    act.Should().Throw<ArgumentException>()
       .WithMessage("Expiry date cannot be in the past.");
  }

  // Règle métier : Taxe à 5.5% à emporter (TakeAway)
  [Fact]
  public void TaxRate_WhenDestinationIsTakeAway_ShouldBe5_5Percent()
  {
    // Arrange
    var validEan = Ean13.Create("1111111111111");
    var futureDate = DateTime.UtcNow.Date.AddDays(10);

    // Act
    var product = new FoodProduct(validEan, "Lait", 1.00m, futureDate, ConsumptionType.TakeAway);

    // Assert
    product.TaxRate.Should().Be(5.5m);
  }

  // Règle métier : Taxe à 10% sur place (DineIn)
  [Fact]
  public void TaxRate_WhenDestinationIsDineIn_ShouldBe10Percent()
  {
    // Arrange
    var validEan = Ean13.Create("1111111111111");
    var futureDate = DateTime.UtcNow.Date.AddDays(10);

    // Act
    var product = new FoodProduct(validEan, "Burger", 5.00m, futureDate, ConsumptionType.DineIn);

    // Assert
    product.TaxRate.Should().Be(10.0m);
  }
}
