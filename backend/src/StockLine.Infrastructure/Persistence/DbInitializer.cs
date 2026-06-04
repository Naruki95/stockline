using System;
using System.Collections.Generic;
using System.Linq;
using StockLine.Domain.Entities;
using StockLine.Domain.ValueObjects;
using StockLine.Infrastructure.Persistence;

namespace StockLine.Infrastructure.Persistence
{
  public static class DbInitializer
  {
    public static void Seed(StockLineDbContext context)
    {
      // 1. S'assurer que la base existe
      context.Database.EnsureCreated();

      // 2. Si la base contient déjà des produits, on ne fait rien
      if (context.Products.Any())
      {
        return;
      }

      // 3. Création des Produits Alimentaires (FoodProduct)
      // Utilisation de codes EAN-13 valides (fictifs mais au bon format 13 chiffres)
      var foodProducts = new List<FoodProduct>
            {
                new FoodProduct(Ean13.Create("3017620422003"), "Sac de Café Grain Arabica 1kg", 18.20m, DateTime.UtcNow.AddMonths(6), ConsumptionType.TakeAway),
                new FoodProduct(Ean13.Create("3250390001244"), "Carton Sucre en Poudre 10kg", 14.00m, DateTime.UtcNow.AddYears(1), ConsumptionType.TakeAway),
                new FoodProduct(Ean13.Create("3155250000032"), "Pack Eau Minérale 6x1.5L", 3.50m, DateTime.UtcNow.AddMonths(3), ConsumptionType.Both),
                new FoodProduct(Ean13.Create("3228857000166"), "Plat Préparé Lasagnes Box", 6.50m, DateTime.UtcNow.AddDays(14), ConsumptionType.DineIn)
            };

      // 4. Création des Produits Non-Alimentaires (NonFoodProduct)
      var nonFoodProducts = new List<NonFoodProduct>
            {
                new NonFoodProduct(Ean13.Create("6925281932748"), "PC Portable Pro 15'' i7 16Go", 899.00m, PackagingCondition.New),
                new NonFoodProduct(Ean13.Create("4948570117498"), "Écran PC 27'' 4K IPS", 249.50m, PackagingCondition.New),
                new NonFoodProduct(Ean13.Create("0191114092524"), "Souris Ergonomique Optique", 45.00m, PackagingCondition.Refurbished),
                new NonFoodProduct(Ean13.Create("3154841101103"), "Palette Europe Bois Standard", 24.99m, PackagingCondition.New),
                new NonFoodProduct(Ean13.Create("3253561054328"), "Boîte à Outils Complète 92 Pcs", 65.00m, PackagingCondition.New),
                new NonFoodProduct(Ean13.Create("3430750501222"), "Perceuse Visseuse Sans Fil 18V", 120.00m, PackagingCondition.Unsellable)
            };

      // 5. Simulation de l'historique des Mouvements de Stock via les méthodes métiers du Domaine

      // Café Grain : Entrée de 100, puis une vente (Sale) de 15
      foodProducts[0].RecordSupply(100);
      foodProducts[0].RecordSale(15);

      // Sucre : Juste une entrée de 50
      foodProducts[1].RecordSupply(50);

      // Eau Minérale : Entrée de 200, puis un inventaire de sécurité fixé à 190
      foodProducts[2].RecordSupply(200);
      foodProducts[2].RecordInventory(190);

      // PC Portable : Entrée de 10, vente de 2
      nonFoodProducts[0].RecordSupply(10);
      nonFoodProducts[0].RecordSale(2);

      // Écran PC : Entrée de 15
      nonFoodProducts[1].RecordSupply(15);

      // Palette Bois : Entrée de 500, vente de 120
      nonFoodProducts[3].RecordSupply(500);
      nonFoodProducts[3].RecordSale(120);

      // 6. Ajout des listes au Context EF Core
      // Comme FoodProduct et NonFoodProduct héritent de Product, EF Core sait dans quelles tables les ranger
      context.Products.AddRange(foodProducts);
      context.Products.AddRange(nonFoodProducts);

      // 7. Sauvegarde finale
      context.SaveChanges();
    }
  }
}
