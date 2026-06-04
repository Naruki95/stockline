namespace StockLine.Domain.ValueObjects;

public record Ean13
{
  public string Value { get; }
  private Ean13(string value) => Value = value;

  public static Ean13 Create(string value)
  {
    // Check value if not null, only digits and length equals to 13
    if (string.IsNullOrWhiteSpace(value) || value.Length != 13 || !value.All(char.IsDigit))
    {
      throw new ArgumentException("The reference number must be a valid EAN-13 code (13 digits).");
    }
    return new Ean13(value);
  }
}
