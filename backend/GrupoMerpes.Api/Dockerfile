FROM mcr.microsoft.com/dotnet/sdk:6.0 AS build
WORKDIR /src
COPY GrupoMerpes.Api.csproj .
RUN dotnet restore GrupoMerpes.Api.csproj
COPY . .
RUN dotnet publish GrupoMerpes.Api.csproj -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:6.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "GrupoMerpes.Api.dll"]
