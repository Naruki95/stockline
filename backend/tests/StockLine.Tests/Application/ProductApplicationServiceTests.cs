using System;
using System.Threading.Tasks;
using Xunit;
using FluentAssertions;
using NSubstitute;
using StockLine.Application.Products;
using StockLine.Application.Products.DTOs;
using StockLine.Application.Common.Interfaces;
using StockLine.Domain.Entities;
using StockLine.Domain.ValueObjects;

namespace StockLine.Tests.Application;

public class ProductApplicationServiceTests
{
  private readonly IProductRepository _repositoryMock;
  private readonly ProductApplicationService _sut; // SUT = System Under Test

  public ProductApplicationServiceTests()
  {
    // On mock l'interface d'infrastructure grâce à NSubstitute
    _repositoryMock = Substitute.For<IProductRepository>();
    _sut = new ProductApplicationService(_repositoryMock);
  }

  [Fact]
  public async Task CreateProductAsync_WhenProductAlreadyExists_ShouldThrowInvalidOperationException()
  {
    // Arrange
    var dto = new CreateProductDto(
        Reference: "1111111111111",
        Name: "Produit Doublon",
        IsFood: false,
        PriceExclTax: 10.00m,
        ExpiryDate: null,
        FoodDestination: null,
        PackagingCondition: 0,
        InitialQuantity: 0
    );

    // On configure le mock pour simuler qu'un produit existe déjà avec cet EAN
    _repositoryMock.GetByReferenceAsync(Arg.Any<Ean13>())
                   .Returns(Substitute.For<Product>(Ean13.Create(dto.Reference), dto.Name, dto.PriceExclTax));

    // Act
    Func<Task> act = async () => await _sut.CreateProductAsync(dto);

    // Assert
    await act.Should().ThrowAsync<InvalidOperationException>()
             .WithMessage("A product with this reference already exists.");

    // On vérifie que la méthode Add n'a JAMAIS été appelée (sécurité métier)
    await _repositoryMock.DidNotReceive().AddAsync(Arg.Any<Product>());
  }

  [Fact]
  public async Task CreateProductAsync_WhenProductIsNew_ShouldSaveProductInRepository()
  {
    // Arrange
    var dto = new CreateProductDto(
        Reference: "2222222222222",
        Name: "Nouvel Article Non Food",
        IsFood: false,
        PriceExclTax: 15.50m,
        ExpiryDate: null,
        FoodDestination: null,
        PackagingCondition: 0, // New
        InitialQuantity: 5
    );

    // On simule qu'aucun produit n'existe
    _repositoryMock.GetByReferenceAsync(Arg.Any<Ean13>()).Returns((Product)null!);

    // Act
    await _sut.CreateProductAsync(dto);

    // Assert
    // On vérifie que le repository a BIEN reçu l'ordre d'ajouter le produit
    await _repositoryMock.Received(1).AddAsync(Arg.Is<Product>(p =>
        p.Reference.Value == dto.Reference &&
        p.Name == dto.Name
    ));
  }
}
