using LevantVolt.Models;

namespace LevantVolt.Services;

public static class PricingService
{
    public static QuoteTotals Calculate(Quote q)
    {
        if (q is null || string.IsNullOrWhiteSpace(q.Company) || string.IsNullOrWhiteSpace(q.Country) ||
            string.IsNullOrWhiteSpace(q.Currency) || q.Currency.Length != 3 || !q.Currency.All(char.IsAsciiLetter) ||
            q.Decimals is < 0 or > 3 || q.Lines is null || q.Lines.Count is < 1 or > 500 ||
            q.Taxes is null || q.Taxes.Count > 10 || q.Lines.Any(l => l is null || string.IsNullOrWhiteSpace(l.Name) ||
                l.Quantity <= 0 || l.Quantity > 1000000 || l.UnitCost < 0 || l.UnitCost > 1000000000) ||
            new[] { q.Waste, q.Overhead, q.Contingency, q.Profit }.Any(x => x < 0 || x > 1000) ||
            q.Taxes.Any(t => t is null || string.IsNullOrWhiteSpace(t.Name) || t.Rate < 0 || t.Rate > 100))
            throw new ArgumentException("Check company, country, currency, quantities, costs and rates.");
        decimal Money(decimal value) => Math.Round(value, q.Decimals, MidpointRounding.AwayFromZero);
        decimal materials = q.Lines.Where(l => l.Material).Sum(l => Money(l.Quantity * l.UnitCost));
        decimal other = q.Lines.Where(l => !l.Material).Sum(l => Money(l.Quantity * l.UnitCost));
        // Apply markups in order, before tax.
        decimal waste = Money(materials * q.Waste / 100);
        decimal overhead = Money((materials + other + waste) * q.Overhead / 100);
        decimal contingency = Money((materials + other + waste + overhead) * q.Contingency / 100);
        decimal cost = materials + other + waste + overhead + contingency;
        decimal profit = Money(cost * q.Profit / 100);
        decimal subtotal = cost + profit;
        var taxes = new List<TaxTotal>();
        decimal total = subtotal;
        foreach (var tax in q.Taxes)
        {
            var amount = Money((tax.Compound ? total : subtotal) * tax.Rate / 100);
            taxes.Add(new(tax.Name, amount));
            total += amount;
        }
        return new(materials, other, waste, overhead, contingency, profit, subtotal, taxes, total);
    }
}
