using GrupoMerpes.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace GrupoMerpes.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        ConfigureAppUser(modelBuilder);
        ConfigureProduct(modelBuilder);
        ConfigureOrder(modelBuilder);
        ConfigureOrderItem(modelBuilder);

        SeedData.Apply(modelBuilder);
    }

    private static void ConfigureAppUser(ModelBuilder modelBuilder)
    {
        var entity = modelBuilder.Entity<AppUser>();

        entity.ToTable("Users");
        entity.HasKey(u => u.Id);

        entity.Property(u => u.Name)
            .IsRequired()
            .HasMaxLength(120);

        entity.Property(u => u.Email)
            .IsRequired()
            .HasMaxLength(180);

        entity.Property(u => u.PasswordHash)
            .IsRequired();

        entity.Property(u => u.CreatedAtUtc)
            .IsRequired();

        // Un email no puede repetirse entre usuarios.
        entity.HasIndex(u => u.Email)
            .IsUnique();
    }

    private static void ConfigureProduct(ModelBuilder modelBuilder)
    {
        var entity = modelBuilder.Entity<Product>();

        entity.ToTable("Products");
        entity.HasKey(p => p.Id);

        entity.Property(p => p.Name)
            .IsRequired()
            .HasMaxLength(120);

        entity.Property(p => p.Description)
            .IsRequired()
            .HasMaxLength(500);

        // decimal(12,2): nunca float/double para dinero, evita errores de redondeo
        // binario en precios y totales. 12,2 deja margen sobre pesos colombianos
        // sin decimales de uso comun, sin ser tan ajustado como para desbordarse.
        entity.Property(p => p.Price)
            .IsRequired()
            .HasPrecision(12, 2);

        entity.Property(p => p.ImageUrl)
            .IsRequired();

        entity.Property(p => p.Stock)
            .IsRequired();

        // Sin HasDefaultValue a nivel de columna: EF Core no puede distinguir "false
        // explicito" de "no establecido" para un bool con default de BD (ambos
        // coinciden con el default de CLR), lo que podria ignorar una desactivacion
        // real de producto. El default true ya vive correctamente en la entidad C#.
        entity.Property(p => p.IsActive)
            .IsRequired();

        entity.Property(p => p.CreatedAtUtc)
            .IsRequired();

        // Consultas de catalogo siempre filtran por productos activos.
        entity.HasIndex(p => p.IsActive);
    }

    private static void ConfigureOrder(ModelBuilder modelBuilder)
    {
        var entity = modelBuilder.Entity<Order>();

        entity.ToTable("Orders");
        entity.HasKey(o => o.Id);

        entity.Property(o => o.Total)
            .IsRequired()
            .HasPrecision(12, 2);

        entity.Property(o => o.Status)
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(20)
            .HasDefaultValue(OrderStatus.Pending);

        entity.Property(o => o.CreatedAtUtc)
            .IsRequired();

        entity.HasOne(o => o.User)
            .WithMany(u => u.Orders)
            .HasForeignKey(o => o.UserId)
            // No se permite borrar un usuario que ya tiene pedidos: se preserva el
            // historial de compras en vez de destruirlo en cascada.
            .OnDelete(DeleteBehavior.Restrict);

        entity.HasIndex(o => o.UserId);
        entity.HasIndex(o => o.CreatedAtUtc);
    }

    private static void ConfigureOrderItem(ModelBuilder modelBuilder)
    {
        var entity = modelBuilder.Entity<OrderItem>();

        entity.ToTable("OrderItems");
        entity.HasKey(oi => oi.Id);

        entity.Property(oi => oi.Quantity)
            .IsRequired();

        entity.Property(oi => oi.UnitPrice)
            .IsRequired()
            .HasPrecision(12, 2);

        // Subtotal es una columna calculada por PostgreSQL (Quantity * UnitPrice),
        // no un valor que el backend o el frontend deban recordar mantener sincronizado.
        // Garantiza correccion a nivel de base de datos sin depender de ningun cliente.
        entity.Property(oi => oi.Subtotal)
            .HasPrecision(12, 2)
            .HasComputedColumnSql("\"Quantity\" * \"UnitPrice\"", stored: true);

        entity.HasOne(oi => oi.Order)
            .WithMany(o => o.Items)
            .HasForeignKey(oi => oi.OrderId)
            // Un OrderItem no tiene sentido sin su Order: si el pedido se borra, sus
            // lineas se borran con el.
            .OnDelete(DeleteBehavior.Cascade);

        entity.HasOne(oi => oi.Product)
            .WithMany(p => p.OrderItems)
            .HasForeignKey(oi => oi.ProductId)
            // No se permite borrar un producto que ya aparece en algun pedido: se
            // preserva el historial. Retirar un producto del catalogo se hace con
            // Product.IsActive = false, nunca eliminandolo.
            .OnDelete(DeleteBehavior.Restrict);

        entity.HasIndex(oi => oi.OrderId);
        entity.HasIndex(oi => oi.ProductId);
    }
}
