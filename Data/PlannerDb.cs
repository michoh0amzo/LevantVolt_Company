using Microsoft.EntityFrameworkCore;
using LevantVolt.Models;
namespace LevantVolt.Data;
public sealed class PlannerDb(DbContextOptions<PlannerDb> options):DbContext(options)
{
    public DbSet<Worker> Workers => Set<Worker>();
    public DbSet<Supplier> Suppliers => Set<Supplier>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<Booking> Bookings => Set<Booking>();
    public DbSet<Setting> Settings => Set<Setting>();
    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Booking>().HasIndex(x=>new {x.WorkerId,x.Day}).IsUnique();
        b.Entity<Booking>().HasOne<Worker>().WithMany().HasForeignKey(x=>x.WorkerId).OnDelete(DeleteBehavior.Restrict);
        b.Entity<Product>().HasOne<Supplier>().WithMany().HasForeignKey(x=>x.SupplierId);
        b.Entity<Booking>().HasOne<Project>().WithMany().HasForeignKey(x=>x.ProjectId);
    }
}
