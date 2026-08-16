using GrupoMerpes.Api.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// La connection string nunca esta hardcodeada: viene de appsettings (dev local) o de
// las variables de entorno ConnectionStrings__DefaultConnection que inyecta Docker
// Compose (ver .env.example). Las migraciones se aplican de forma explicita con
// `dotnet ef database update` (ver docs/database.md) - no se llama Database.Migrate()
// aqui a proposito, para que el esquema de la base de datos sea siempre reproducible
// mediante un paso deliberado, no un efecto secundario silencioso del arranque.
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();
