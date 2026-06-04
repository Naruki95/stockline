using System.ComponentModel.DataAnnotations;

namespace StockLine.Application.Products.DTOs;

public record CreateProductDto(
    [Required] string Reference,
    [Required] string Name,
    [Required] bool IsFood,
    [Required]
    [Range(0.01, double.MaxValue, ErrorMessage = "Price must be higher than 0.01")]
    decimal PriceExclTax,

    DateTime? ExpiryDate,

    [Range(0, 2, ErrorMessage = "Food destination must be between 0 (TakeAway) and 2 (Both).")]
    int? FoodDestination,

    [Range(0, 2, ErrorMessage = "Condition must be between 0 (New) and 2 (Unsellable).")]
    int? PackagingCondition,

    int InitialQuantity
);
