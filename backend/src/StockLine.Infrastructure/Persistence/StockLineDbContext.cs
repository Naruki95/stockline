using Microsoft.EntityFrameworkCore;
using StockLine.Domain.Entities;
using StockLine.Domain.ValueObjects;

namespace StockLine.Infrastructure.Persistence;

public class StockLineDbContext : DbContext
{
  public DbSet<Product> Products => Set<Product>();

  public StockLineDbContext(DbContextOptions<StockLineDbContext> options) : base(options) { }

  protected override void OnModelCreating(ModelBuilder modelBuilder)
  {
    base.OnModelCreating(modelBuilder);

    modelBuilder.Entity<Product>(builder =>
    {
      builder.HasKey(p => p.Reference);
      builder.Property(p => p.Reference).HasConversion(ean => ean.Value, val => Ean13.Create(val)).HasColumnName("Reference");
      builder.Property(p => p.Name).IsRequired().HasMaxLength(200);
      builder.Property(p => p.PriceExclTax).HasConversion<double>();

      builder.HasDiscriminator<string>("ProductType")
              .HasValue<FoodProduct>("Food")
              .HasValue<NonFoodProduct>("NonFood");

      builder.HasMany(p => p.Movements).WithOne().HasForeignKey("ProductReference").IsRequired().OnDelete(DeleteBehavior.Cascade);
      builder.Navigation(p => p.Movements).Metadata.SetPropertyAccessMode(PropertyAccessMode.Field);
    });

    modelBuilder.Entity<StockMovement>(builder =>
    {
      builder.HasKey(m => m.Id);
      builder.Property(m => m.Id).ValueGeneratedNever();
      builder.Property(m => m.Type).HasConversion(t => t.ToString(), t => (MovementType)Enum.Parse(typeof(MovementType), t));
    });

  }
}
